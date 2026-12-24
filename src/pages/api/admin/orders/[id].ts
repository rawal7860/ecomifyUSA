import { apiHandler, ApiError, loadOrder, requireAdmin, siteOrigin } from "@/lib/server/api";
import { emailClient } from "@/lib/server/email";
import { stripe } from "@/lib/server/payments";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";
import { money } from "@/lib/catalog";
import { ORDER_STATUS } from "@/lib/orders";

const STAFF = { admin: true, user: null } as const;

export default apiHandler({
  GET: async (req, res) => {
    requireAdmin(req);
    const order = await loadOrder(req.query.id, STAFF);
    const { data: documents, error } = await supabaseAdmin().from("order_documents").select("*").eq("order_id", order.id).order("created_at");
    if (error) throw error;
    return res.status(200).json({ order, documents });
  },

  PATCH: async (req, res) => {
    requireAdmin(req);
    const order = await loadOrder(req.query.id, STAFF);
    const body = req.body || {};
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const lines: string[] = [];

    if (body.status !== undefined && body.status !== order.status) {
      if (!ORDER_STATUS[body.status]) throw new ApiError(400, "Unknown status.");
      updates.status = body.status;
      updates.completed_at = body.status === "completed" ? new Date().toISOString() : null;
      lines.push(`Your order for ${order.service_type} is now: ${ORDER_STATUS[body.status].label}.`);
    }
    if (typeof body.message === "string" && body.message.trim() !== (order.client_message || "")) {
      const message = body.message.trim().slice(0, 2000);
      updates.client_message = message || null;
      if (message) lines.push(`Message from our team: ${message}`);
    }
    if (body.amount !== undefined) {
      if (order.payment_status !== "quote" && order.payment_status !== "unpaid") throw new ApiError(409, "The price cannot change after payment.");
      const amount = Math.round(Number(body.amount) * 100) / 100;
      if (!(amount >= 1 && amount <= 50000)) throw new ApiError(400, "Enter a price between $1 and $50,000.");
      if (amount !== Number(order.amount) || order.payment_status === "quote") {
        if (order.stripe_session_id) {
          const open = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
          if (open.status === "complete") throw new ApiError(409, "The client has just paid this order. Reload the page.");
          if (open.status === "open") await stripe().checkout.sessions.expire(open.id);
        }
        updates.amount = amount;
        updates.payment_status = "unpaid";
        updates.line_items = [{ label: order.service_type, amount }];
        lines.push(`The price for ${order.service_type} is ${money(amount)}. You can pay in your portal.`);
      }
    }
    if (body.markPaid === true) {
      if (order.payment_status !== "unpaid") throw new ApiError(409, "Only an unpaid order can be marked as paid.");
      updates.payment_status = "paid";
      updates.paid_at = new Date().toISOString();
      if (!updates.status && order.status === "pending") updates.status = "processing";
      lines.push(`We received your payment of ${money(order.amount)}.`);
    }

    const { data, error } = await supabaseAdmin().from("orders").update(updates).eq("id", order.id).eq("payment_status", order.payment_status).select("*").maybeSingle();
    if (error) throw error;
    if (!data) throw new ApiError(409, "This order changed while you were editing. Reload the page.");
    if (lines.length) {
      await emailClient(order.customer_email, {
        subject: `Update on order ${order.order_number}`,
        lines: [`Hi ${order.customer_name || "there"},`, ...lines],
        link: { label: "Open your order", url: `${siteOrigin(req)}/portal/orders/${order.id}` },
      });
    }
    return res.status(200).json({ order: data });
  },
});
