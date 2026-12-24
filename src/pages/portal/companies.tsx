import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import PortalLayout, { formatDate, Notice } from "@/components/portal/PortalLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ANNUAL_REPORTS, nextRenewal, renewalStateFee } from "@/lib/annualReports";
import { PRICES, money } from "@/lib/catalog";
import { STATES_BY_NAME, stateName } from "@/lib/formationStates";

const EMPTY = { name: "", state_code: "", entity_type: "LLC", formed_on: "" };
const select = "h-10 w-full rounded-md border border-input bg-white px-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:text-sm";

function Company({ company, onRemoved }: { company: Tables<"companies">; onRemoved: () => void }) {
  const [error, setError] = useState("");
  // The rules cover LLCs. Corporations follow other dates in several states.
  const isLlc = company.entity_type === "LLC";
  const rule = ANNUAL_REPORTS[company.state_code];
  const renewal = isLlc ? nextRenewal(company.state_code, company.formed_on) : null;
  const stateFee = renewalStateFee(company.state_code);
  const soon = renewal && renewal.days <= 60;

  const remove = async () => {
    if (!window.confirm(`Remove ${company.name} from your list?`)) return;
    const { error: removeError } = await supabase.from("companies").delete().eq("id", company.id);
    if (removeError) setError("This company could not be removed. Please try again."); else onRemoved();
  };

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">{company.name}</h2>
          <p className="text-sm text-slate-600">{stateName(company.state_code)} {company.entity_type}, formed {formatDate(`${company.formed_on}T12:00:00`)}</p>
        </div>
        {(!isLlc || renewal) && <Link href={{ pathname: "/checkout", query: { service: "annual-renewal", state: company.state_code, companyName: company.name, entity: company.entity_type, formedOn: company.formed_on } }}><Button className="bg-blue-600 hover:bg-blue-700">Renew</Button></Link>}
      </div>
      {renewal ? (
        <dl className={`mt-4 grid gap-3 rounded-xl p-4 text-sm sm:grid-cols-3 ${soon ? "bg-amber-50" : "bg-slate-50"}`}>
          <div><dt className="text-slate-600">File by</dt><dd className="font-bold">{renewal.label}{soon && (renewal.days < 0 ? ", due now" : renewal.days === 0 ? ", today" : `, in ${renewal.days} ${renewal.days === 1 ? "day" : "days"}`)}</dd></div>
          <div><dt className="text-slate-600">What to file</dt><dd className="font-semibold">{rule.report}</dd></div>
          <div><dt className="text-slate-600">{stateFee === null ? "State fee" : "Total with state fee"}</dt><dd className="font-semibold">{stateFee === null ? `${rule.fee}, we quote the total` : money(PRICES.annualRenewal + stateFee)}</dd></div>
        </dl>
      ) : (
        <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{isLlc ? `${stateName(company.state_code)} does not ask most LLCs for an annual report. Federal and other state filings can still apply.` : "Corporation dates depend on your tax year. Order a renewal and we confirm the date and fee."}</p>
      )}
      <button type="button" onClick={() => void remove()} className="mt-3 text-sm font-medium text-slate-500 hover:text-red-700">Remove from list</button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </li>
  );
}

export default function CompaniesPage() {
  const userId = useSession()?.user.id;
  const [companies, setCompanies] = useState<Tables<"companies">[] | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error: loadError } = await supabase.from("companies").select("*").eq("user_id", userId).order("name");
    if (loadError) setError("Your companies could not be loaded. Please refresh the page."); else setCompanies(data);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    setBusy(true);
    setError("");
    const { error: addError } = await supabase.from("companies").insert({ ...form, name: form.name.trim(), user_id: userId });
    setBusy(false);
    if (addError) { setError("This company could not be added. Check the details and try again."); return; }
    setForm(EMPTY);
    setOpen(false);
    void load();
  };

  return (
    <PortalLayout title="Companies and renewals" action={!open && <Button variant="outline" onClick={() => setOpen(true)}>Add a company</Button>}>
      <div className="space-y-5">
        {error && <Notice>{error}</Notice>}
        {open && (
          <form onSubmit={add} className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="text-lg font-bold">Add a company</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="name">Company name</Label><Input id="name" required maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="state">State</Label><select id="state" required className={select} value={form.state_code} onChange={(e) => setForm({ ...form, state_code: e.target.value })}><option value="">Choose</option>{STATES_BY_NAME.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select></div>
              <div className="space-y-2"><Label htmlFor="type">Type</Label><select id="type" className={select} value={form.entity_type} onChange={(e) => setForm({ ...form, entity_type: e.target.value })}><option>LLC</option><option>Corporation</option></select></div>
              <div className="space-y-2"><Label htmlFor="formed">Formation date</Label><Input id="formed" type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={form.formed_on} onChange={(e) => setForm({ ...form, formed_on: e.target.value })} /></div>
            </div>
            <div className="mt-5 flex gap-3"><Button type="submit" disabled={busy} className="bg-blue-600 hover:bg-blue-700">{busy ? "Adding…" : "Add company"}</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
          </form>
        )}
        {!companies && !error && <p role="status" className="text-slate-600">Loading your companies…</p>}
        {companies?.length === 0 && !open && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="text-lg font-bold">No companies yet</h2><p className="mt-1 text-slate-600">Add your LLC to see when its state renewal is due.</p></div>}
        <ul className="space-y-4">{companies?.map((c) => <Company key={c.id} company={c} onRemoved={() => void load()} />)}</ul>
        {companies && companies.length > 0 && <p className="text-xs text-slate-500">Dates are a guide, and totals are for filing on time. If the state has added a late fee, we tell you before we file.</p>}
      </div>
    </PortalLayout>
  );
}
