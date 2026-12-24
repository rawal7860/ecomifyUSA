import { useRef, useState } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { api, errorText } from "@/lib/api";
import { ACCEPT, checkFile } from "@/lib/documents";

/** Upload button. Files go straight from the browser to private storage. */
export default function DocumentUpload({ orderId, label, admin = false, text = "Upload", disabled = false, onUploaded }: { orderId: string; label: string; admin?: boolean; text?: string; disabled?: boolean; onUploaded: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        const { error: invalid } = checkFile(file.name, file.size);
        if (invalid) throw new Error(`${file.name}: ${invalid}`);
        const target = await api<{ path: string; token: string; mime: string }>("/api/documents/upload-url", { method: "POST", admin, body: { orderId, fileName: file.name, size: file.size } });
        const { error: uploadError } = await supabase.storage.from("client-documents").uploadToSignedUrl(target.path, target.token, new Blob([file], { type: target.mime }), { contentType: target.mime });
        if (uploadError) throw new Error(`${file.name} did not upload. Please try again.`);
        await api("/api/documents", { method: "POST", admin, body: { orderId, path: target.path, label, fileName: file.name } });
      }
    } catch (uploadError) {
      setError(errorText(uploadError));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
      onUploaded();
    }
  };

  return (
    <div>
      <input ref={input} type="file" multiple accept={ACCEPT} aria-label={`Upload ${label}`} className="sr-only" tabIndex={-1} onChange={(e) => void upload(e.target.files)} />
      <button type="button" disabled={busy || disabled} onClick={() => input.current?.click()} aria-label={`${text} ${label}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-blue-600 px-3.5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
        {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{busy ? "Uploading…" : text}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
