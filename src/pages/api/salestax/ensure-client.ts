import { apiHandler, requireUser } from "@/lib/server/api";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

const text = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 200) : "");

export default apiHandler({
  // Creates the client's own sales tax record the first time they open that part of the portal.
  POST: async (req, res) => {
    const user = await requireUser(req);
    const db = supabaseAdmin();
    const meta = user.user_metadata || {};
    const { data: profile } = await db.from("profiles").select("full_name,business_name,phone").eq("id", user.id).maybeSingle();
    const name = text(meta.full_name) || profile?.full_name || user.email || "";
    const { error } = await db.from("salestax_clients").upsert({
      user_id: user.id,
      email: user.email || "",
      full_name: name,
      company_name: text(meta.company_name) || profile?.business_name || name,
      platform: text(meta.platform) || "Other",
      phone: text(meta.phone) || profile?.phone || "",
    }, { onConflict: "user_id", ignoreDuplicates: true });
    if (error) throw error;
    const { data, error: readError } = await db.from("salestax_clients").select("*").eq("user_id", user.id).single();
    if (readError) throw readError;
    return res.status(200).json({ client: data });
  },
});
