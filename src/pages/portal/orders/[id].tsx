import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { CheckCircle2, Circle, LoaderCircle } from "lucide-react";
import PortalLayout, { formatDate, Notice, StatusPill } from "@/components/portal/PortalLayout";
import DocumentRow from "@/components/portal/DocumentRow";
import DocumentUpload from "@/components/portal/DocumentUpload";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { api, errorText } from "@/lib/api";
import { describeDetails, getService, money, type LineItem, type Selections } from "@/lib/catalog";
import { ORDER_STATUS, PAYMENT_STATUS, type OrderDocument } from "@/lib/orders";

export default function OrderPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const userId = useSession()?.user.id;
  const [order, setOrder] = useState<Tables<"orders"> | null>(null);
  const [documents, setDocuments] = useState<OrderDocument[]>([]);
  const [error, setError] = useState("");
  const [payError, setPayError] = useState("");
  const [paying, setPaying] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    if (!id || !userId) return;
    const [orderResult, documentResult] = await Promise.all([
      supabase.from("orders").select("*").eq("id", id).eq("user_id", userId).maybeSingle(),
      supabase.from("order_documents").select("*").eq("order_id", id).order("created_at"),
    ]);
    if (orderResult.error || documentResult.error) { setError("This order could not be loaded. Please refresh the page."); return; }
    if (!orderResult.data) { setError("We could not find this order in your account."); return; }
    setOrder(orderResult.data);
    setDocuments(documentResult.data as OrderDocument[]);
  }, [id, userId]);

  // On the way back from Stripe, confirm the payment first, then show the order.
  const returned = router.query.payment === "done";
  useEffect(() => {
    if (!id || !userId) return;
    void (async () => {
      if (returned) {
        try {
          const result = await api<{ paid: boolean; processing?: boolean }>(`/api/orders/${id}/check-payment`, { method: "POST" });
          setClearing(!result.paid && Boolean(result.processing));
        } catch { /* the webhook also records the payment */ }
      }
      await load();
    })();
  }, [id, userId, returned, load]);

  const pay = async () => {
    setPaying(true);
    setPayError("");
    try {
      const { url } = await api<{ url: string }>(`/api/orders/${id}/pay`, { method: "POST" });
      window.location.assign(url);
    } catch (e) {
      setPayError(errorText(e));
      setPaying(false);
      void load();
    }
  };

  if (error) return <PortalLayout title="Order"><Notice>{error} <Link href="/portal" className="font-semibold underline">Back to your orders</Link></Notice></PortalLayout>;
  if (!order) return <PortalLayout title="Order"><p role="status" className="text-slate-600">Loading your order…</p></PortalLayout>;

  const service = getService(order.service_id);
  const delivered = documents.filter((d) => d.kind === "delivered");
  const mine = documents.filter((d) => d.kind === "client");
  const requested = service?.documents || [];
  const missing = requested.filter((r) => r.required && !mine.some((d) => d.label === r.label));
  const others = mine.filter((d) => !requested.some((r) => r.label === d.label));
  const cancelled = order.status === "cancelled";
  const completed = order.status === "completed";
  const locked = cancelled || completed;
  const paid = order.payment_status === "paid";
  const steps = [
    { label: "Order placed", done: true },
    { label: "Documents", done: completed || missing.length === 0 },
    { label: "Payment", done: paid },
    { label: "Completed", done: completed },
  ];
  const details = describeDetails(order.service_id, order.details as Selections);
  const lineItems = (order.line_items as unknown as LineItem[]) || [];

  return (
    <PortalLayout title={order.service_type}>
      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span>{order.order_number}{order.created_at && `, ${formatDate(order.created_at)}`}</span>
        <StatusPill value={ORDER_STATUS[order.status]} /><StatusPill value={PAYMENT_STATUS[order.payment_status]} />
      </div>

      <div className="space-y-6">
        {returned && paid && <Notice tone="success">Payment received. We have started work on your order.</Notice>}
        {clearing && <Notice tone="info">Your bank is still processing the payment. This page updates once it clears.</Notice>}
        {router.query.new && !paid && !returned && <Notice tone="success">Your order is saved. {missing.length ? "Upload your documents below" : "Everything we need is here"}{order.payment_status === "unpaid" ? `${missing.length ? ", then" : ". You can"} pay to start the work.` : ". We will send you a price soon."}</Notice>}
        {order.client_message && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"><p className="font-semibold">Message from ecomifyUSA</p><p className="mt-1 whitespace-pre-line">{order.client_message}</p></div>}

        {!cancelled && (
          <ol className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-4">
            {steps.map((step) => <li key={step.label} className={`flex items-center gap-2 text-sm font-semibold ${step.done ? "text-emerald-800" : "text-slate-500"}`}>{step.done ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <Circle className="h-5 w-5 shrink-0" />}{step.label}<span className="sr-only">{step.done ? "done" : "to do"}</span></li>)}
          </ol>
        )}

        {delivered.length > 0 && (
          <section className="rounded-2xl border border-emerald-200 bg-white p-5 md:p-6">
            <h2 className="text-lg font-bold">Your completed documents</h2>
            <ul className="mt-2 divide-y divide-slate-100">{delivered.map((d) => <DocumentRow key={d.id} document={d} />)}</ul>
          </section>
        )}

        {(!locked || mine.length > 0) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="text-lg font-bold">Documents from you</h2>
            {!locked && <p className="mt-1 text-sm text-slate-600">PDF, image, Word, Excel, CSV or ZIP, up to 15 MB each. Only you and our team can open them.</p>}
            <div className="mt-4 divide-y divide-slate-100">
              {requested.map((r) => {
                const files = mine.filter((d) => d.label === r.label);
                if (locked && !files.length) return null;
                return (
                  <div key={r.label} className="py-4 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><p className="font-semibold text-slate-900">{r.label} {files.length ? <CheckCircle2 aria-label="received" className="inline h-4 w-4 text-emerald-600" /> : <span className="text-sm font-normal text-slate-500">{r.required ? "(needed)" : "(optional)"}</span>}</p>{r.help && <p className="text-sm text-slate-600">{r.help}</p>}</div>
                      {!locked && <DocumentUpload orderId={order.id} label={r.label} text={files.length ? "Add another" : "Upload"} onUploaded={() => void load()} />}
                    </div>
                    {files.length > 0 && <ul>{files.map((d) => <DocumentRow key={d.id} document={d} onRemoved={locked ? undefined : () => void load()} />)}</ul>}
                  </div>
                );
              })}
              {(!locked || others.length > 0) && (
                <div className="py-4 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="font-semibold text-slate-900">Other files</p>
                    {!locked && <DocumentUpload orderId={order.id} label="Other document" onUploaded={() => void load()} />}
                  </div>
                  {others.length > 0 && <ul>{others.map((d) => <DocumentRow key={d.id} document={d} onRemoved={locked ? undefined : () => void load()} />)}</ul>}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
          <h2 className="text-lg font-bold">Payment</h2>
          {order.payment_status === "quote" ? <p className="mt-2 text-sm text-slate-600">We are preparing your price. You will see it here and can pay once it is ready.</p> : (
            <dl className="mt-4 space-y-2 text-sm">
              {lineItems.map((item) => <div key={item.label} className="flex justify-between gap-4"><dt className="text-slate-600">{item.label}</dt><dd className="font-semibold">{money(item.amount)}</dd></div>)}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold"><dt>Total</dt><dd>{money(order.amount)}</dd></div>
            </dl>
          )}
          {order.payment_status === "unpaid" && !cancelled && !clearing && (
            <div className="mt-5">
              {missing.length > 0 && <p className="mb-3 text-sm text-slate-600">You can pay now and add the missing documents after. Work starts when we have both.</p>}
              <Button size="lg" onClick={() => void pay()} disabled={paying} className="w-full bg-blue-600 hover:bg-blue-700 sm:w-auto">{paying && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}Pay {money(order.amount)}</Button>
              <p className="mt-2 text-xs text-slate-500">You pay on Stripe. We never see your card number.</p>
              {payError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{payError}</p>}
            </div>
          )}
          {paid && order.paid_at && <p className="mt-3 text-sm text-emerald-800">Paid on {formatDate(order.paid_at)}</p>}
        </section>

        {(details.length > 0 || order.notes) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="text-lg font-bold">Order details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              {details.map((d) => <div key={d.label}><dt className="text-slate-500">{d.label}</dt><dd className="mt-0.5 whitespace-pre-line font-medium">{d.value}</dd></div>)}
              {order.notes && <div className="sm:col-span-2"><dt className="text-slate-500">Notes</dt><dd className="mt-0.5 whitespace-pre-line font-medium">{order.notes}</dd></div>}
            </dl>
          </section>
        )}
      </div>
    </PortalLayout>
  );
}
