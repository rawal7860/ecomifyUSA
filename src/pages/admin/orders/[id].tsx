import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { AdminShell } from "@/components/salestax/AdminShell";
import DocumentRow from "@/components/portal/DocumentRow";
import DocumentUpload from "@/components/portal/DocumentUpload";
import { formatDate, Notice, StatusPill } from "@/components/portal/PortalLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Tables } from "@/integrations/supabase/types";
import { api, errorText } from "@/lib/api";
import { describeDetails, getService, money, type Selections } from "@/lib/catalog";
import { STATES_BY_NAME } from "@/lib/formationStates";
import { ORDER_STATUS, PAYMENT_STATUS, type OrderDocument } from "@/lib/orders";

type Order = Tables<"orders">;
const control = "w-full rounded-md border border-input bg-white px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600";
const box = "rounded-2xl border border-slate-200 bg-white p-5 md:p-6";

function AddCompany({ order }: { order: Order }) {
  const [form, setForm] = useState({ name: order.business_name || "", state: order.state_code || "", formedOn: "" });
  const [result, setResult] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api("/api/admin/companies", { method: "POST", admin: true, body: { orderId: order.id, ...form } });
      setResult({ tone: "success", text: `${form.name} is now in the client's portal.` });
    } catch (e) { setResult({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };
  return (
    <section className={box}>
      <h2 className="font-bold">Track this company's renewals</h2>
      <p className="mt-1 text-sm text-slate-600">The client sees the next state renewal date in their portal.</p>
      <form onSubmit={add} className="mt-4 space-y-3">
        <div className="space-y-1.5"><Label htmlFor="c-name">Company name</Label><Input id="c-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="c-state">State</Label><select id="c-state" required className={control} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}><option value="">Choose</option>{STATES_BY_NAME.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select></div>
        <div className="space-y-1.5"><Label htmlFor="c-date">Formation date</Label><Input id="c-date" type="date" required value={form.formedOn} onChange={(e) => setForm({ ...form, formedOn: e.target.value })} /></div>
        <Button type="submit" variant="outline" disabled={busy || result?.tone === "success"}>Add to portal</Button>
        {result && <Notice tone={result.tone}>{result.text}</Notice>}
      </form>
    </section>
  );
}

function OrderAdmin({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [documents, setDocuments] = useState<OrderDocument[]>([]);
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const show = (next: Order) => {
    setOrder(next);
    setStatus(next.status);
    setMessage(next.client_message || "");
    setAmount(next.payment_status === "quote" ? "" : String(next.amount));
  };
  const loadDocuments = useCallback(async () => {
    try { setDocuments((await api<{ documents: OrderDocument[] }>(`/api/admin/orders/${id}`, { admin: true })).documents); } catch (e) { setNotice({ tone: "error", text: errorText(e) }); }
  }, [id]);
  useEffect(() => {
    api<{ order: Order; documents: OrderDocument[] }>(`/api/admin/orders/${id}`, { admin: true })
      .then((r) => { show(r.order); setDocuments(r.documents); }).catch((e) => setNotice({ tone: "error", text: errorText(e) }));
  }, [id]);

  const update = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setNotice(null);
    try {
      show((await api<{ order: Order }>(`/api/admin/orders/${id}`, { method: "PATCH", admin: true, body })).order);
      setNotice({ tone: "success", text: done });
    } catch (e) { setNotice({ tone: "error", text: errorText(e) }); } finally { setBusy(false); }
  };

  if (!order) return notice ? <Notice>{notice.text}</Notice> : <p role="status" className="text-slate-600">Loading order…</p>;
  const clientFiles = documents.filter((d) => d.kind === "client");
  const delivered = documents.filter((d) => d.kind === "delivered");
  const missing = (getService(order.service_id)?.documents || []).filter((r) => r.required && !clientFiles.some((d) => d.label === r.label));
  const priceOpen = order.payment_status === "quote" || order.payment_status === "unpaid";

  return (
    <div className="space-y-5">
      <Link href="/admin" className="text-sm font-semibold text-blue-700 hover:underline">All orders</Link>
      <div className="flex flex-wrap items-center gap-2"><h2 className="mr-2 text-2xl font-bold">{order.service_type}</h2><StatusPill value={ORDER_STATUS[order.status]} /><StatusPill value={PAYMENT_STATUS[order.payment_status]} /></div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className={box}>
            <h2 className="font-bold">Client and order</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-slate-500">Client</dt><dd className="font-medium">{order.customer_name}</dd></div>
              <div><dt className="text-slate-500">Email</dt><dd className="break-words font-medium"><a className="text-blue-700 underline" href={`mailto:${order.customer_email}`}>{order.customer_email}</a></dd></div>
              <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{order.customer_phone}</dd></div>
              <div><dt className="text-slate-500">Order</dt><dd className="font-medium">{order.order_number}{order.created_at && `, ${formatDate(order.created_at)}`}</dd></div>
              {describeDetails(order.service_id, order.details as Selections).map((d) => <div key={d.label}><dt className="text-slate-500">{d.label}</dt><dd className="whitespace-pre-line break-words font-medium">{d.value}</dd></div>)}
              {order.notes && <div className="sm:col-span-2"><dt className="text-slate-500">Client notes</dt><dd className="whitespace-pre-line font-medium">{order.notes}</dd></div>}
            </dl>
          </section>

          <section className={box}>
            <h2 className="font-bold">Documents from the client</h2>
            {missing.length > 0 && <p className="mt-2 text-sm text-amber-900">Still missing: {missing.map((m) => m.label).join(", ")}</p>}
            {clientFiles.length ? <ul className="mt-2 divide-y divide-slate-100">{clientFiles.map((d) => <DocumentRow key={d.id} document={d} admin />)}</ul> : <p className="mt-2 text-sm text-slate-600">Nothing uploaded yet.</p>}
          </section>

          <section className={box}>
            <h2 className="font-bold">Completed documents for the client</h2>
            <p className="mt-1 text-sm text-slate-600">The client can download these as soon as you upload them.</p>
            {delivered.length > 0 && <ul className="mt-2 divide-y divide-slate-100">{delivered.map((d) => <DocumentRow key={d.id} document={d} admin onRemoved={() => void loadDocuments()} />)}</ul>}
            {order.user_id ? (
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1 space-y-1.5"><Label htmlFor="doc-label">Document name</Label><Input id="doc-label" maxLength={120} placeholder="Articles of Organization" value={label} onChange={(e) => setLabel(e.target.value)} /></div>
                <DocumentUpload orderId={order.id} label={label.trim()} admin text="Upload" disabled={!label.trim()} onUploaded={() => void loadDocuments()} />
              </div>
            ) : <p className="mt-3 text-sm text-slate-600">This was a guest order from the old checkout, so there is no portal to deliver to.</p>}
          </section>
        </div>

        <div className="space-y-5">
          <section className={box}>
            <h2 className="font-bold">Update the client</h2>
            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); void update({ status, message }, "Order updated."); }}>
              <div className="space-y-1.5"><Label htmlFor="status">Status</Label><select id="status" className={control} value={status} onChange={(e) => setStatus(e.target.value)}>{Object.entries(ORDER_STATUS).map(([value, s]) => <option key={value} value={value}>{s.label}</option>)}</select></div>
              <div className="space-y-1.5"><Label htmlFor="message">Message shown on the order</Label><textarea id="message" maxLength={2000} className={`${control} min-h-24`} placeholder="Your passport copy is blurry. Please upload a clearer one." value={message} onChange={(e) => setMessage(e.target.value)} /></div>
              <Button type="submit" disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700">Save</Button>
            </form>
          </section>

          <section className={box}>
            <h2 className="font-bold">Payment</h2>
            {priceOpen ? (
              <>
                <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void update({ amount }, "Price saved. The client can pay now."); }}>
                  <div className="space-y-1.5"><Label htmlFor="amount">Total price in USD, with state fee</Label><Input id="amount" type="number" min="1" max="50000" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                  <Button type="submit" variant="outline" disabled={busy} className="w-full">{order.payment_status === "quote" ? "Send price" : "Change price"}</Button>
                </form>
                {order.payment_status === "unpaid" && <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Mark ${money(order.amount)} as paid? Only do this if you received the money another way.`)) void update({ markPaid: true }, "Marked as paid."); }} className="mt-4 text-sm font-semibold text-slate-600 underline">Paid another way</button>}
              </>
            ) : <p className="mt-2 text-sm">{money(order.amount)}{order.paid_at && `, paid ${formatDate(order.paid_at)}`}</p>}
          </section>

          {order.user_id && <AddCompany order={order} />}
        </div>
      </div>
    </div>
  );
}

export default function AdminOrderPage() {
  const { id } = useRouter().query;
  return <AdminShell title="Order">{typeof id === "string" && <OrderAdmin key={id} id={id} />}</AdminShell>;
}
