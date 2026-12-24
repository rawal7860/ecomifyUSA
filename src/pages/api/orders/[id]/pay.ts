import type Stripe from "stripe";
import { apiHandler, ApiError, loadOrder, requireUser, siteOrigin } from "@/lib/server/api";
import { recordPayment, stripe } from "@/lib/server/payments";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

export default apiHandler({
  POST: async (req, res) => {
    const user = await requireUser(req);
    const order = await loadOrder(req.query.id, { admin: false, user });
    if (order.payment_status === "paid") throw new ApiError(409, "This order is already paid.");
    if (order.payment_status === "quote") throw new ApiError(409, "We are still preparing the price for this order.");
    if (order.payment_status !== "unpaid" || order.status === "cancelled") throw new ApiError(409, "This order can no longer be paid.");

    const cents = Math.round(Number(order.amount) * 100);
    if (!(cents > 0)) throw new ApiError(409, "This order has no price yet. Please contact support.");
    const origin = siteOrigin(req);
    const page = `${origin}/portal/orders/${order.id}`;

    // Reuse a checkout that is still open, so one order cannot be paid twice.
    if (order.stripe_session_id) {
      let previous: Stripe.Checkout.Session | null = null;
      try { previous = await stripe().checkout.sessions.retrieve(order.stripe_session_id); } catch (error) {
        if ((error as Stripe.errors.StripeError)?.code !== "resource_missing") throw error;
      }
      if (previous && (await recordPayment(previous, origin))) return res.status(200).json({ url: page });
      if (previous?.status === "complete") throw new ApiError(409, "Your payment is being processed. This page updates when it clears.");
      if (previous?.status === "open") {
        if (previous.amount_total === cents && previous.url && previous.success_url?.startsWith(origin)) return res.status(200).json({ url: previous.url });
        await stripe().checkout.sessions.expire(previous.id);
      }
    }

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      client_reference_id: order.id,
      line_items: [{
        quantity: 1,
        price_data: { currency: "usd", unit_amount: cents, product_data: { name: order.service_type, description: `Order ${order.order_number}` } },
      }],
      metadata: { order_id: order.id, order_number: order.order_number },
      payment_intent_data: { description: `${order.service_type}, ${order.order_number}`, metadata: { order_id: order.id } },
      success_url: `${page}?payment=done`,
      cancel_url: page,
    }, { idempotencyKey: `${order.id}:${cents}:${order.stripe_session_id || "first"}:${origin}` });

    const { error } = await supabaseAdmin().from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
    if (error) throw error;
    return res.status(200).json({ url: session.url });
  },
});
