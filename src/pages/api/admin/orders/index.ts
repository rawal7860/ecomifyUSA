import { apiHandler, requireAdmin } from "@/lib/server/api";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

export default apiHandler({
  GET: async (req, res) => {
    requireAdmin(req);
    const { data, error } = await supabaseAdmin().from("orders")
      .select("id,order_number,service_type,business_name,state,status,payment_status,amount,customer_name,customer_email,created_at")
      .order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    return res.status(200).json({ orders: data });
  },
});
