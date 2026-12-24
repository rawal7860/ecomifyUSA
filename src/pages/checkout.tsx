import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { Check, LoaderCircle } from "lucide-react";
import { SEO } from "@/components/SEO";
import Logo from "@/components/Logo";
import AccountLink from "@/components/AccountLink";
import { ReviewStrip } from "@/components/Reviews";
import ServiceFields from "@/components/ServiceFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import { api, errorText } from "@/lib/api";
import { CATEGORIES, SERVICES, getService, money, validateSelections, type Selections } from "@/lib/catalog";
import { authService } from "@/services/authService";

const DRAFT_KEY = "ecomify-order-draft";
const NEXT = "/checkout?resume=1";

interface Draft { serviceId: string; details: Selections; fullName: string; phone: string; notes: string }

function saveDraft(draft: Draft) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* private mode */ } }
function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch { /* private mode */ } }
function readDraft(): Draft | null { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch { return null; } }

export default function CheckoutPage() {
  const router = useRouter();
  const session = useSession();
  const [serviceId, setServiceId] = useState("");
  const [details, setDetails] = useState<Selections>({});
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmEmail, setConfirmEmail] = useState(false);

  const service = getService(serviceId);
  const price = useMemo(() => service?.price(details), [service, details]);

  // Start from the link (state page, service page, renewal button) or from a saved draft.
  useEffect(() => {
    if (!router.isReady) return;
    const { service: wanted, resume, ...query } = router.query;
    const draft = resume ? readDraft() : null;
    if (draft && getService(draft.serviceId)) {
      setServiceId(draft.serviceId); setDetails(draft.details); setFullName(draft.fullName); setPhone(draft.phone); setNotes(draft.notes);
      return;
    }
    const chosen = getService(wanted);
    if (!chosen) { setServiceId(""); return; }
    setServiceId(chosen.id);
    const start: Selections = {};
    for (const field of chosen.fields) {
      const value = query[field.key];
      if (typeof value === "string") start[field.key] = field.type === "checkbox" ? value === "1" : value;
    }
    setDetails(start);
  }, [router.isReady, router.query]);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    void supabase.from("profiles").select("full_name,phone").eq("id", userId).maybeSingle().then(({ data }) => {
      setFullName((v) => v || data?.full_name || "");
      setPhone((v) => v || data?.phone || "");
    });
  }, [userId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!service) return;
    const { error: invalid } = validateSelections(service, details);
    if (invalid) { setError(invalid); return; }
    setBusy(true);
    setError("");
    saveDraft({ serviceId: service.id, details, fullName, phone, notes });
    try {
      if (!session) {
        if (mode === "new") {
          const result = await authService.signUp(email.trim(), password, fullName.trim(), NEXT);
          if (result.error) {
            setMode("existing");
            throw new Error("This email already has an account. Enter your password to sign in.");
          }
          if (!result.data?.session) { setConfirmEmail(true); setBusy(false); return; }
        } else {
          const { user, error: signInError } = await authService.signIn(email.trim(), password);
          if (!user) throw new Error(signInError?.message || "Wrong email or password.");
        }
      }
      const { id } = await api<{ id: string }>("/api/orders", { method: "POST", body: { serviceId: service.id, details, fullName, phone, notes } });
      clearDraft();
      await router.push(`/portal/orders/${id}?new=1`);
    } catch (submitError) {
      setError(errorText(submitError));
      setBusy(false);
    }
  };

  const total = price?.quote ? "Quote" : price && price.total > 0 ? money(price.total) : "";

  return (
    <>
      <SEO title="Place an order - ecomifyUSA" description="Order US or UK company formation, EIN, renewals, sales tax and tax filing online." />
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4"><Link href="/"><Logo /></Link><AccountLink /></div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
          {confirmEmail ? (
            <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <h1 className="text-2xl font-bold text-slate-900">Confirm your email to finish</h1>
              <p className="mt-3 text-slate-600">We sent a link to <strong>{email}</strong>. Open it on this device and your order will be waiting, ready to place. Check your spam folder too.</p>
            </section>
          ) : !service ? (
            <>
              <h1 className="text-3xl font-bold text-slate-900">What do you need?</h1>
              <ReviewStrip className="mt-3" />
              <div className="mt-8 space-y-10">
                {CATEGORIES.map((category) => (
                  <section key={category}>
                    <h2 className="mb-4 text-lg font-bold text-slate-900">{category}</h2>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {SERVICES.filter((s) => s.category === category).map((s) => (
                        <Link key={s.id} href={{ pathname: "/checkout", query: { service: s.id } }} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-md">
                          <span className="font-semibold text-slate-900">{s.name}</span>
                          <span className="mt-1 flex-1 text-sm text-slate-600">{s.summary}</span>
                          <span className="mt-3 font-bold text-blue-700">{s.priceLabel}</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_340px]">
              <div className="space-y-6">
                <div>
                  <Link href="/checkout" className="text-sm font-semibold text-blue-700 hover:underline">Choose another service</Link>
                  <h1 className="mt-2 text-3xl font-bold text-slate-900">{service.name}</h1>
                  <p className="mt-1 text-slate-600">{service.summary}</p>
                </div>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
                  <h2 className="mb-5 text-lg font-bold text-slate-900">Order details</h2>
                  <ServiceFields service={service} values={details} onChange={(key, value) => { setDetails((d) => ({ ...d, [key]: value })); setError(""); }} />
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
                  <h2 className="mb-5 text-lg font-bold text-slate-900">Your contact details</h2>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="fullName">Full name *</Label><Input id="fullName" autoComplete="name" required maxLength={200} value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
                    <div className="space-y-2"><Label htmlFor="phone">Phone or WhatsApp *</Label><Input id="phone" type="tel" autoComplete="tel" required maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
                    <div className="space-y-2 sm:col-span-2"><Label htmlFor="notes">Notes</Label><textarea id="notes" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-20 w-full rounded-md border border-input bg-white px-3 py-2 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:text-sm" /></div>
                  </div>
                </section>

                {session === null && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
                    <h2 className="text-lg font-bold text-slate-900">{mode === "new" ? "Create your account" : "Sign in"}</h2>
                    <p className="mt-1 text-sm text-slate-600">Your order and documents stay in your private portal.</p>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2"><Label htmlFor="email">Email *</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                      <div className="space-y-2">
                        <Label htmlFor="password">{mode === "new" ? "Password (at least 8 characters) *" : "Password *"}</Label>
                        <Input id="password" type="password" autoComplete={mode === "new" ? "new-password" : "current-password"} minLength={mode === "new" ? 8 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} />
                      </div>
                    </div>
                    <button type="button" onClick={() => { setMode(mode === "new" ? "existing" : "new"); setError(""); }} className="mt-4 text-sm font-semibold text-blue-700 hover:underline">
                      {mode === "new" ? "I already have an account" : "Create a new account"}
                    </button>
                  </section>
                )}
              </div>

              <aside>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-6">
                  <h2 className="text-lg font-bold text-slate-900">Summary</h2>
                  {price?.quote ? (
                    <p className="mt-4 text-sm text-slate-600">We confirm the exact price, including the state fee, in your portal. You only pay after you see it.</p>
                  ) : price?.lineItems.length ? (
                    <dl className="mt-4 space-y-3 text-sm">
                      {price.lineItems.map((item) => <div key={item.label} className="flex justify-between gap-4"><dt className="text-slate-600">{item.label}</dt><dd className="font-semibold text-slate-900">{money(item.amount)}</dd></div>)}
                      <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold"><dt>Total</dt><dd className="text-blue-700">{total}</dd></div>
                    </dl>
                  ) : <p className="mt-4 text-sm text-slate-600">Fill in the details to see your price.</p>}

                  {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
                  <Button type="submit" size="lg" disabled={busy || session === undefined} className="mt-5 w-full bg-blue-600 hover:bg-blue-700">
                    {busy && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}{price?.quote ? "Request price" : "Place order"}
                  </Button>
                  <p className="mt-4 text-xs text-slate-500">Next, you upload documents{price?.quote ? "." : " and pay by card."} By ordering you accept our <Link href="/terms-of-service" className="underline">terms</Link> and <Link href="/refund-policy" className="underline">refund policy</Link>.</p>
                  {service.documents.length > 0 && (
                    <div className="mt-5 border-t border-slate-200 pt-5">
                      <h3 className="text-sm font-semibold text-slate-900">Documents to have ready</h3>
                      <ul className="mt-2 space-y-1.5 text-sm text-slate-600">{service.documents.map((d) => <li key={d.label} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />{d.label}{!d.required && " (optional)"}</li>)}</ul>
                    </div>
                  )}
                  <ReviewStrip className="mt-5 flex-col border-t border-slate-200 pt-5" />
                </div>
              </aside>
            </form>
          )}
        </main>
      </div>
    </>
  );
}
