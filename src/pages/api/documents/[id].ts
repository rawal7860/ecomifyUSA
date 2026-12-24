import type { NextApiRequest } from "next";
import { apiHandler, ApiError, loadOrder, requireActor, uuidParam } from "@/lib/server/api";
import { DOCUMENT_BUCKET, supabaseAdmin } from "@/lib/server/supabaseAdmin";

async function loadDocument(req: NextApiRequest) {
  const actor = await requireActor(req);
  const { data: document, error } = await supabaseAdmin().from("order_documents").select("*").eq("id", uuidParam(req.query.id)).maybeSingle();
  if (error) throw error;
  if (!document) throw new ApiError(404, "Document not found.");
  const order = await loadOrder(document.order_id, actor);
  return { actor, document, order };
}

export default apiHandler({
  GET: async (req, res) => {
    const { document } = await loadDocument(req);
    const { data, error } = await supabaseAdmin().storage.from(DOCUMENT_BUCKET).createSignedUrl(document.storage_path, 60, { download: document.file_name });
    if (error) throw error;
    return res.status(200).json({ url: data.signedUrl });
  },
  DELETE: async (req, res) => {
    const { actor, document, order } = await loadDocument(req);
    if (!actor.admin && document.kind !== "client") throw new ApiError(403, "This document was added by ecomifyUSA and cannot be removed.");
    if (!actor.admin && order.status === "completed") throw new ApiError(409, "This order is completed, so its documents are kept.");
    const db = supabaseAdmin();
    const { error: storageError } = await db.storage.from(DOCUMENT_BUCKET).remove([document.storage_path]);
    if (storageError) throw storageError;
    const { error } = await db.from("order_documents").delete().eq("id", document.id);
    if (error) throw error;
    return res.status(200).json({ removed: true });
  },
});
