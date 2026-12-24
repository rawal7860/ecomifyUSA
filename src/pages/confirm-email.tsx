import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { SEO } from "@/components/SEO";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { safeNext } from "@/services/authService";

/** Landing page for the link in the confirmation email. */
export default function ConfirmEmailPage() {
  const router = useRouter();
  const session = useSession();
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    if (session) { void router.replace(safeNext(router.query.next)); return; }
    const timer = setTimeout(() => setExpired(true), 4000);
    return () => clearTimeout(timer);
  }, [session, router]);

  return (
    <>
      <SEO title="Confirm your email - ecomifyUSA" noindex />
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4 text-center">
        <Logo />
        {expired && !session ? (
          <div className="max-w-md space-y-4">
            <h1 className="text-2xl font-bold text-slate-900">Sign in to continue</h1>
            <p className="text-slate-600">This link was already used or has expired. If you confirmed your email before, just sign in.</p>
            <Link href={{ pathname: "/login", query: { next: safeNext(router.query.next) } }}><Button size="lg" className="bg-blue-600 hover:bg-blue-700">Sign in</Button></Link>
          </div>
        ) : <p role="status" className="text-slate-600">Confirming your email…</p>}
      </main>
    </>
  );
}
