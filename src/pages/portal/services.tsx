import { useState } from "react";
import Link from "next/link";
import PortalLayout from "@/components/portal/PortalLayout";
import { Button } from "@/components/ui/button";
import { ANNUAL_REPORTS, renewalStateFee } from "@/lib/annualReports";
import { CATEGORIES, PRICES, SERVICES, money } from "@/lib/catalog";
import { STATES_BY_NAME, stateName } from "@/lib/formationStates";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function due(code: string) {
  const rule = ANNUAL_REPORTS[code].rule;
  if (rule.kind === "none") return "Not required";
  if (rule.kind === "quarter") return "Every year, in the quarter you formed";
  if (rule.kind === "anniversary") return `Every ${rule.every === 1 ? "year" : "2 years"}, in the month you formed`;
  return `Every ${rule.every === 1 ? "year" : "2 years"}, by ${MONTHS[rule.month - 1]} ${rule.day}`;
}

export default function ServicesPage() {
  const [state, setState] = useState("");
  const report = ANNUAL_REPORTS[state];
  const stateFee = renewalStateFee(state);

  return (
    <PortalLayout title="Order a service">
      <section className="mb-10 rounded-2xl border border-blue-200 bg-blue-50 p-5 md:p-7">
        <h2 className="text-lg font-bold">LLC renewal by state</h2>
        <p className="mt-1 text-sm text-slate-700">{money(PRICES.annualRenewal)} plus the official state fee. Pick your state to see the total and the due date.</p>
        <label htmlFor="renewal-state" className="sr-only">State</label>
        <select id="renewal-state" value={state} onChange={(e) => setState(e.target.value)} className="mt-4 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:max-w-xs">
          <option value="">Choose a state</option>
          {STATES_BY_NAME.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
        {report && (
          <div className="mt-5" aria-live="polite">
            <dl className="grid gap-4 rounded-xl bg-white p-5 text-sm sm:grid-cols-3">
              <div><dt className="text-slate-600">What to file</dt><dd className="font-semibold">{report.report}</dd></div>
              <div><dt className="text-slate-600">When</dt><dd className="font-semibold">{due(state)}</dd></div>
              <div><dt className="text-slate-600">{stateFee === null ? "State fee" : "Your total"}</dt><dd className="font-semibold">{stateFee === null ? report.fee : `${money(PRICES.annualRenewal + stateFee)} (${money(PRICES.annualRenewal)} service + ${money(stateFee)} state fee)`}</dd></div>
            </dl>
            {report.rule.kind === "none"
              ? <p className="mt-3 text-sm text-slate-700">{stateName(state)} does not ask most LLCs for this report. You may still need a registered agent and federal filings.</p>
              : <Link href={{ pathname: "/checkout", query: { service: "annual-renewal", state, entity: "LLC" } }} className="mt-4 inline-block"><Button className="bg-blue-600 hover:bg-blue-700">Renew my {stateName(state)} LLC</Button></Link>}
          </div>
        )}
      </section>

      <div className="space-y-9">
        {CATEGORIES.map((category) => (
          <section key={category}>
            <h2 className="mb-3 text-lg font-bold">{category}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {SERVICES.filter((s) => s.category === category).map((s) => (
                <Link key={s.id} href={{ pathname: "/checkout", query: { service: s.id } }} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-400">
                  <span className="font-semibold">{s.name}</span><span className="mt-1 flex-1 text-sm text-slate-600">{s.summary}</span><span className="mt-3 font-bold text-blue-700">{s.priceLabel}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PortalLayout>
  );
}
