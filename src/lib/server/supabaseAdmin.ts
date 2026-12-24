import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const DOCUMENT_BUCKET = "client-documents";

let client: SupabaseClient | null = null;

/** Full-access database client. Server only: never import this from a page or component. */
export function supabaseAdmin() {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}
