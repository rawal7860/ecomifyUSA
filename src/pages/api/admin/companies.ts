import { apiHandler, ApiError, loadOrder, requireAdmin } from "@/lib/server/api";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";
import { FORMATION_STATES } from "@/lib/formationStates";

export default apiHandler({
  // Adds a finished company to the client's portal so its renewals are tracked.
  POST: async (req, res) => {
    requireAdmin(req);
    const order = await loadOrder(req.body?.orderId, { admin: true, user: null });
    if (!order.user_id) throw new ApiError(409, "This order has no client account.");
    const name = String(req.body?.name || "").trim().slice(0, 200);
    const state = String(req.body?.state || "");
    const formedOn = String(req.body?.formedOn || "");
    if (!name || !FORMATION_STATES.some((s) => s.code === state) || !/^\d{4}-\d\d-\d\d$/.test(formedOn) || Number.isNaN(Date.parse(formedOn))) {
      throw new ApiError(400, "Enter the company name, state and formation date.");
    }
    const { error } = await supabaseAdmin().from("companies").insert({ user_id: order.user_id, name, state_code: state, entity_type: order.entity_type || "LLC", formed_on: formedOn });
    if (error) throw error;
    return res.status(201).json({ added: true });
  },
});
