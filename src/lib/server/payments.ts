import Stripe from "stripe";
import { ApiError } from "@/lib/server/api";
import { emailClient, emailStaff } from "@/lib/server/email";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";
import { money } from "@/lib/catalog";

let client: Stripe | null = null;

export function stripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new ApiError(503, "Card payment is not available right now. Your order is saved. Please contact support to pay.");
    client = new Stripe(key);
  }
  return client;
}

/**
 * Marks the order paid if Stripe says this checkout was paid in full.
 * Called by the webhook and again when the customer returns from Stripe, so it is
 * safe to run more than once and only the first run sends emails.
 */
export async function recordPayment(session: Stripe.Checkout.Session, origin: string) {
  const orderId = session.metadata?.order_id;
  if (!orderId || session.payment_status !== "paid") return false;
  const db = supabaseAdmin();
  const { data: order, error } = await db.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error) throw error;
  if (!order) return false;
  if (order.payment_status !== "unpaid") return order.payment_status === "paid";
  if (session.currency !== "usd" || (session.amount_total ?? 0) < Math.round(Number(order.amount) * 100)) {
    console.error(`Payment for order ${order.order_number} does not match its price. Check Stripe session ${session.id}.`);
    return false;
  }
  const { data: updated, error: updateError } = await db.from("orders").update({
    payment_status: "paid",
    paid_at: new Date().toISOString(),
    status: order.status === "pending" ? "processing" : order.status,
    stripe_session_id: session.id,
    stripe_payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null,
    updated_at: new Date().toISOString(),
  }).eq("id", order.id).eq("payment_status", "unpaid").select("id");
  if (updateError) throw updateError;
  if (updated?.length) {
    await Promise.all([
      emailClient(order.customer_email, {
        subject: `Payment received for order ${order.order_number}`,
        lines: [`Hi ${order.customer_name || "there"},`, `We received ${money(order.amount)} for ${order.service_type}. We have started work on your order.`, "If you still have documents to send, please upload them in your portal."],
        link: { label: "Open your order", url: `${origin}/portal/orders/${order.id}` },
      }),
      emailStaff({
        subject: `Paid: ${order.order_number}, ${order.service_type}`,
        lines: [`${order.customer_name || order.customer_email} paid ${money(order.amount)} for ${order.service_type}.`],
        link: { label: "Open in admin", url: `${origin}/admin/orders/${order.id}` },
      }),
    ]);
  }
  return true;
}
