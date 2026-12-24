import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Building2, FileText, LayoutGrid, LogOut, MessageCircle, Package, Receipt, User } from "lucide-react";
import { SEO } from "@/components/SEO";
import Logo from "@/components/Logo";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { href: "/portal", label: "Orders", icon: Package },
  { href: "/portal/documents", label: "Documents", icon: FileText },
  { href: "/portal/companies", label: "Companies and renewals", icon: Building2 },
  { href: "/portal/services", label: "Order a service", icon: LayoutGrid },
  { href: "/salestax/portal/dashboard", label: "Sales tax filings", icon: Receipt },
  { href: "/portal/profile", label: "Profile", icon: User },
];

/** Shell for every signed-in client page. Children only render once the client is signed in. */
export default function PortalLayout({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    if (session === null) void router.replace({ pathname: "/login", query: { next: router.asPath } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const signOut = async () => {
    await router.push("/");
    await supabase.auth.signOut();
  };
  const active = (href: string) => (href === "/portal" ? router.pathname === href || router.pathname.startsWith("/portal/orders") : router.pathname === href);

  return (
    <>
      <SEO title={`${title} - ecomifyUSA`} noindex />
      <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 lg:flex">
          <Link href="/" className="mb-8"><Logo /></Link>
          <nav className="space-y-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${active(href) ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"}`}><Icon className="h-4 w-4" />{label}</Link>
            ))}
          </nav>
          <div className="mt-auto space-y-1 border-t border-slate-100 pt-4">
            <a href="https://wa.me/13072180376" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><MessageCircle className="h-4 w-4" />WhatsApp support</a>
            <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="border-b border-slate-200 bg-white lg:hidden">
            <div className="flex h-14 items-center justify-between px-4"><Link href="/"><Logo /></Link><button onClick={signOut} className="p-2 text-sm font-semibold text-slate-600">Sign out</button></div>
            <nav className="flex gap-2 overflow-x-auto px-4 pb-3">
              {NAV.map(({ href, label }) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ${active(href) ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>{label}</Link>)}
            </nav>
          </header>
          <main className="mx-auto max-w-5xl px-4 py-7 md:px-8 md:py-10">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold md:text-3xl">{title}</h1>{action}</div>
            {session ? children : <p role="status" className="text-slate-600">Loading…</p>}
          </main>
        </div>
      </div>
    </>
  );
}

export function StatusPill({ value }: { value?: { label: string; color: string } }) {
  if (!value) return null;
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${value.color}`}>{value.label}</span>;
}

export function Notice({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "success" | "info" }) {
  const color = { error: "bg-red-50 text-red-800", success: "bg-emerald-50 text-emerald-900", info: "bg-blue-50 text-blue-900" }[tone];
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg p-4 text-sm ${color}`}>{children}</div>;
}

export const formatDate = (value: string) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
