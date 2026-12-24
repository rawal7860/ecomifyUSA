import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { SEO } from "@/components/SEO";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";

/** Landing page for the link in the password reset email. */
export default function NewPasswordPage() {
  const router = useRouter();
  const session = useSession();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (session) return;
    const timer = setTimeout(() => setExpired(true), 4000);
    return () => clearTimeout(timer);
  }, [session]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) { setError(updateError.message); setBusy(false); return; }
    await router.replace("/portal");
  };

  return (
    <>
      <SEO title="Choose a new password - ecomifyUSA" noindex />
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4">
        <Logo />
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Choose a new password</h1>
          {session ? (
            <form onSubmit={save} className="mt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New password (at least 8 characters)</Label>
                <Input id="password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              <Button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700">{busy ? "Saving…" : "Save password"}</Button>
            </form>
          ) : expired ? (
            <p className="mt-4 text-slate-600">This link has expired. <Link href="/reset-password" className="font-semibold text-blue-700 underline">Send a new one</Link>.</p>
          ) : <p role="status" className="mt-4 text-slate-600">Checking your link…</p>}
        </div>
      </main>
    </>
  );
}
