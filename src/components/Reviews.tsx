import { ArrowUpRight, Star } from "lucide-react";
import { GOOGLE, REVIEWS, REVIEWS_CHECKED, TRUSTPILOT } from "@/lib/reviews";

const COLOR = { Google: "text-amber-500", Trustpilot: "text-emerald-600" };

function Stars({ value, source, size = "h-4 w-4" }: { value: number; source: "Google" | "Trustpilot"; size?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={`${size} ${n <= Math.round(value) ? `${COLOR[source]} fill-current` : "fill-slate-200 text-slate-200"}`} />)}
    </span>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? "review" : "reviews"}`;

/** Full reviews section for the home and sales tax pages. */
export default function Reviews() {
  return (
    <section aria-labelledby="reviews-title" className="bg-slate-50 px-4 py-20">
      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[330px_1fr] lg:gap-12">
        <div>
          <h2 id="reviews-title" className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">What clients say about us</h2>
          <p className="mt-3 text-slate-600">Real reviews on Google and Trustpilot. Open any of them to read it in full.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {([GOOGLE, TRUSTPILOT] as const).map((p) => (
              <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-md">
                <span className="text-5xl font-bold tabular-nums tracking-tight text-slate-900">{p.rating.toFixed(1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between font-bold text-slate-900">{p.name}<ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-blue-600" /></span>
                  <Stars value={p.rating} source={p.name as "Google" | "Trustpilot"} />
                  <span className="block text-sm text-slate-600">{plural(p.count)}</span>
                </span>
              </a>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">Ratings as of {REVIEWS_CHECKED}. Our Google profile is under SalesTaxUS, the company behind ecomifyUSA.</p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-0">
          {REVIEWS.map((r) => (
            <li key={r.name}>
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-400 hover:shadow-md">
                <Stars value={5} source={r.source} />
                <blockquote className="mt-3 flex-1 text-lg leading-snug text-slate-900">“{r.quote}”</blockquote>
                <span className="mt-5 flex items-end justify-between gap-3 text-sm">
                  <span><span className="block font-semibold text-slate-900">{r.name}</span>{r.about && <span className="text-slate-600">{r.about}</span>}</span>
                  <span className="shrink-0 text-slate-500">{r.source}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** One-line version for pages where people decide, such as checkout and sign-up. */
export function ReviewStrip({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-6 gap-y-2 text-sm ${className}`}>
      {([GOOGLE, TRUSTPILOT] as const).map((p) => (
        <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-slate-700 hover:text-blue-700">
          <Stars value={p.rating} source={p.name as "Google" | "Trustpilot"} size="h-3.5 w-3.5" />
          <span><strong className="text-slate-900">{p.rating.toFixed(1)}</strong> on {p.name} ({p.count})</span>
        </a>
      ))}
    </div>
  );
}
