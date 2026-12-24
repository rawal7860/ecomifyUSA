import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/salestax/AdminShell";
import { formatDate, Notice, StatusPill } from "@/components/portal/PortalLayout";
import { api, errorText } from "@/lib/api";
import { money } from "@/lib/catalog";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/orders";

interface Row { id: string; order_number: string; service_type: string; business_name: string; state: string; status: string; payment_status: string; amount: number; customer_name: string | null; customer_email: string | null; created_at: string }

const FILTERS: { key: string; label: string; match: (o: Row) => boolean }[] = [
  { key: "open", label: "Open", match: (o) => o.status !== "completed" && o.status !== "cancelled" },
  { key: "quote", label: "Needs a price", match: (o) => o.payment_status === "quote" && o.status !== "cancelled" },
  { key: "work", label: "Paid, to do", match: (o) => o.payment_status === "paid" && o.status !== "completed" && o.status !== "cancelled" },
  { key: "unpaid", label: "Unpaid", match: (o) => o.payment_status === "unpaid" && o.status !== "cancelled" },
  { key: "completed", label: "Completed", match: (o) => o.status === "completed" },
  { key: "all", label: "All", match: () => true },
];

function Orders() {
  const [orders, setOrders] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("open");
  const [search, setSearch] = useState("");

  useEffect(() => { api<{ orders: Row[] }>("/api/admin/orders", { admin: true }).then((r) => setOrders(r.orders)).catch((e) => setError(errorText(e))); }, []);

  const needle = search.trim().toLowerCase();
  const shown = orders?.filter((o) => FILTERS.find((f) => f.key === filter)!.match(o) && (!needle || [o.order_number, o.business_name, o.customer_name, o.customer_email, o.service_type].some((v) => v?.toLowerCase().includes(needle))));

  if (error) return <Notice>{error}</Notice>;
  if (!orders) return <p role="status" className="text-slate-600">Loading orders…</p>;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)} className={`rounded-full px-3.5 py-2 text-sm font-semibold ${filter === f.key ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}>{f.label} {orders.filter(f.match).length}</button>)}
        <input type="search" aria-label="Search orders" placeholder="Search name, email or order" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:ml-auto sm:w-64" />
      </div>
      {!shown?.length ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">No orders here.</p> : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {shown.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="grid gap-2 p-4 hover:bg-slate-50 md:grid-cols-[1.4fr_1.2fr_250px_80px] md:items-center md:gap-5">
                <div className="min-w-0"><p className="truncate font-semibold">{o.service_type}</p><p className="truncate text-sm text-slate-600">{[o.business_name, o.state].filter(Boolean).join(", ")}</p></div>
                <div className="min-w-0 text-sm text-slate-600"><p className="truncate">{o.customer_name} {o.customer_email}</p><p className="text-xs text-slate-500">{o.order_number}, {formatDate(o.created_at)}</p></div>
                <div className="flex flex-wrap gap-2"><StatusPill value={ORDER_STATUS[o.status]} /><StatusPill value={PAYMENT_STATUS[o.payment_status]} /></div>
                <span className="font-bold tabular-nums md:text-right">{o.payment_status === "quote" ? "" : money(o.amount)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminOrdersPage() {
  return <AdminShell title="Orders"><Orders /></AdminShell>;
}
