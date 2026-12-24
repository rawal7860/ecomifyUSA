import { useState } from "react";
import { Download, FileText, Trash2 } from "lucide-react";
import { api, errorText, openDocument } from "@/lib/api";
import { fileSize } from "@/lib/documents";
import type { OrderDocument } from "@/lib/orders";

export default function DocumentRow({ document, admin = false, note, onRemoved }: { document: OrderDocument; admin?: boolean; note?: string; onRemoved?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await action(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  const remove = () => {
    if (!window.confirm(`Remove "${document.file_name}"? This cannot be undone.`)) return;
    void run(async () => { await api(`/api/documents/${document.id}`, { method: "DELETE", admin }); onRemoved?.(); });
  };

  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <FileText className="h-5 w-5 shrink-0 text-slate-400" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{document.label}</p>
          <p className="truncate text-xs text-slate-500">{note ? `${note}, ` : ""}{document.file_name}, {fileSize(document.size_bytes)}</p>
        </div>
        <button type="button" disabled={busy} onClick={() => void run(() => openDocument(document.id, admin))} aria-label={`Download ${document.file_name}`} className="rounded-lg p-2.5 text-blue-700 hover:bg-blue-50 disabled:opacity-50"><Download className="h-4 w-4" /></button>
        {onRemoved && <button type="button" disabled={busy} onClick={remove} aria-label={`Remove ${document.file_name}`} className="rounded-lg p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>}
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </li>
  );
}
