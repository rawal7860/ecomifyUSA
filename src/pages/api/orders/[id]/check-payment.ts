import { apiHandler, loadOrder, requireUser, siteOrigin } from "@/lib/server/api";
import { recordPayment, stripe } from "@/lib/server/payments";

export default apiHandler({
  // Runs when the customer comes back from Stripe, so the order updates even before the webhook arrives.
  POST: async (req, res) => {
    const user = await requireUser(req);
    const order = await loadOrder(req.query.id, { admin: false, user });
    if (order.payment_status !== "unpaid" || !order.stripe_session_id) return res.status(200).json({ paid: order.payment_status === "paid" });
    const session = await stripe().checkout.sessions.retrieve(order.stripe_session_id);
    return res.status(200).json({ paid: await recordPayment(session, siteOrigin(req)), processing: session.status === "complete" });
  },
});
