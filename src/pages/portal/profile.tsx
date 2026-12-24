import { useEffect, useState, type FormEvent } from "react";
import PortalLayout, { Notice } from "@/components/portal/PortalLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";

const FIELDS = [
  { key: "full_name", label: "Full name", complete: "name" },
  { key: "phone", label: "Phone or WhatsApp", complete: "tel" },
  { key: "business_name", label: "Business name", complete: "organization" },
  { key: "address", label: "Street address", complete: "street-address" },
  { key: "city", label: "City", complete: "address-level2" },
  { key: "state", label: "State or province", complete: "address-level1" },
  { key: "zip_code", label: "Postal code", complete: "postal-code" },
] as const;

type Profile = Record<(typeof FIELDS)[number]["key"], string>;

export default function ProfilePage() {
  const session = useSession();
  const userId = session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    void supabase.from("profiles").select("*").eq("id", userId).maybeSingle().then(({ data, error }) => {
      if (error) { setMessage({ tone: "error", text: "Your profile could not be loaded. Please refresh the page." }); return; }
      setProfile(Object.fromEntries(FIELDS.map((f) => [f.key, data?.[f.key] || ""])) as Profile);
    });
  }, [userId]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!userId || !profile) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").upsert({ id: userId, ...profile });
    setMessage(error ? { tone: "error", text: "Your changes were not saved. Please try again." } : { tone: "success", text: "Profile saved." });
    setBusy(false);
  };

  return (
    <PortalLayout title="Profile">
      <div className="space-y-5">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {profile ? (
          <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
            <p className="mb-5 text-sm text-slate-600">Signed in as <strong className="text-slate-900">{session?.user.email}</strong></p>
            <div className="grid gap-5 sm:grid-cols-2">{FIELDS.map((f) => <div key={f.key} className="space-y-2"><Label htmlFor={f.key}>{f.label}</Label><Input id={f.key} autoComplete={f.complete} maxLength={200} value={profile[f.key]} onChange={(e) => setProfile({ ...profile, [f.key]: e.target.value })} /></div>)}</div>
            <Button type="submit" disabled={busy} className="mt-6 bg-blue-600 hover:bg-blue-700">{busy ? "Saving…" : "Save profile"}</Button>
          </form>
        ) : !message && <p role="status" className="text-slate-600">Loading your profile…</p>}
      </div>
    </PortalLayout>
  );
}
