import { apiHandler, ApiError, loadOrder, requireActor, siteOrigin } from "@/lib/server/api";
import { emailClient, emailStaff } from "@/lib/server/email";
import { DOCUMENT_BUCKET, supabaseAdmin } from "@/lib/server/supabaseAdmin";

export default apiHandler({
  // Adds an uploaded file to the order once it is really in storage.
  POST: async (req, res) => {
    const actor = await requireActor(req);
    const order = await loadOrder(req.body?.orderId, actor);
    const kind = actor.admin ? "delivered" : "client";
    const path = String(req.body?.path || "");
    const folder = `${order.id}/${kind}`;
    const objectName = path.slice(folder.length + 1);
    if (!path.startsWith(`${folder}/`) || !/^[0-9a-f-]{36}\.[a-z]{3,4}$/.test(objectName)) throw new ApiError(400, "Upload the file again.");

    const db = supabaseAdmin();
    const { data: files, error: listError } = await db.storage.from(DOCUMENT_BUCKET).list(folder, { search: objectName, limit: 1 });
    if (listError) throw listError;
    const file = files?.find((f) => f.name === objectName);
    if (!file) throw new ApiError(400, "The file did not finish uploading. Please try again.");

    const { data, error } = await db.from("order_documents").insert({
      order_id: order.id,
      user_id: order.user_id,
      kind,
      label: String(req.body?.label || "Document").trim().slice(0, 120) || "Document",
      file_name: String(req.body?.fileName || objectName).trim().slice(0, 200),
      storage_path: path,
      mime_type: file.metadata?.mimetype || "",
      size_bytes: file.metadata?.size || 0,
    }).select("*").single();
    if (error) throw error;

    const origin = siteOrigin(req);
    if (actor.admin) {
      await emailClient(order.customer_email, {
        subject: `New document for order ${order.order_number}`,
        lines: [`Hi ${order.customer_name || "there"},`, `"${data.label}" is ready in your portal.`],
        link: { label: "Open your documents", url: `${origin}/portal/orders/${order.id}` },
      });
    } else if (order.status === "action_required") {
      await emailStaff({
        subject: `Document received: ${order.order_number}`,
        lines: [`${order.customer_name || order.customer_email} uploaded "${data.label}".`],
        link: { label: "Open in admin", url: `${origin}/admin/orders/${order.id}` },
      });
    }
    return res.status(201).json({ document: data });
  },
});
