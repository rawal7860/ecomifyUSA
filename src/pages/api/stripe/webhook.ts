import type { NextApiRequest, NextApiResponse } from "next";
import type Stripe from "stripe";
import { siteOrigin } from "@/lib/server/api";
import { recordPayment, stripe } from "@/lib/server/payments";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

// Stripe signs the exact bytes it sends, so the body must not be parsed first.
export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).end(); }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return res.status(503).json({ error: "Webhook is not configured." });

  let event: Stripe.Event;
  try {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    event = stripe().webhooks.constructEvent(Buffer.concat(chunks), String(req.headers["stripe-signature"] || ""), secret);
  } catch {
    return res.status(400).json({ error: "Invalid signature." });
  }

  try {
    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      await recordPayment(event.data.object, siteOrigin(req));
    } else if (event.type === "charge.refunded" && event.data.object.refunded) {
      const intent = event.data.object.payment_intent;
      const id = typeof intent === "string" ? intent : intent?.id;
      if (id) {
        const { error } = await supabaseAdmin().from("orders").update({ payment_status: "refunded", updated_at: new Date().toISOString() }).eq("stripe_payment_intent", id);
        if (error) throw error;
      }
    }
    return res.status(200).json({ received: true });
  } catch (error) {
    // A 500 makes Stripe try again later.
    console.error("Stripe webhook failed:", error);
    return res.status(500).json({ error: "Webhook failed." });
  }
}
