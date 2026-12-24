import { supabase } from "@/integrations/supabase/client";

/** Calls our own API as the signed-in client, or as staff with the admin cookie. */
export async function api<T = unknown>(url: string, options: { method?: string; body?: unknown; admin?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (!options.admin) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) headers.Authorization = `Bearer ${session.access_token}`;
  }
  let response: Response;
  try {
    response = await fetch(url, { method: options.method || "GET", headers, body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result as T;
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

export async function openDocument(id: string, admin = false) {
  const { url } = await api<{ url: string }>(`/api/documents/${id}`, { admin });
  window.location.assign(url);
}
