import { randomUUID } from "crypto";
import { apiHandler, ApiError, loadOrder, requireActor } from "@/lib/server/api";
import { DOCUMENT_BUCKET, supabaseAdmin } from "@/lib/server/supabaseAdmin";
import { checkFile } from "@/lib/documents";

export default apiHandler({
  // The browser sends the file straight to private storage with this one-time link.
  POST: async (req, res) => {
    const actor = await requireActor(req);
    const order = await loadOrder(req.body?.orderId, actor);
    if (!actor.admin && order.status === "cancelled") throw new ApiError(409, "This order is cancelled.");
    const fileName = String(req.body?.fileName || "");
    const { mime, error: invalid } = checkFile(fileName, Number(req.body?.size));
    if (invalid) throw new ApiError(400, invalid);
    const db = supabaseAdmin();
    if (!actor.admin) {
      const { count, error } = await db.from("order_documents").select("id", { count: "exact", head: true }).eq("order_id", order.id).eq("kind", "client");
      if (error) throw error;
      if ((count || 0) >= 40) throw new ApiError(409, "This order already has 40 files. Remove one first or contact support.");
    }
    const path = `${order.id}/${actor.admin ? "delivered" : "client"}/${randomUUID()}.${fileName.split(".").pop()!.toLowerCase()}`;
    const { data, error } = await db.storage.from(DOCUMENT_BUCKET).createSignedUploadUrl(path);
    if (error) throw error;
    return res.status(200).json({ path, token: data.token, mime });
  },
});
