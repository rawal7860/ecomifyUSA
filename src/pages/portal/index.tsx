import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PortalLayout, { formatDate, Notice, StatusPill } from "@/components/portal/PortalLayout";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import { money } from "@/lib/catalog";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/orders";

interface Row { id: string; order_number: string; service_type: string; business_name: string; state: string; status: string; payment_status: string; amount: number; created_at: string | null; client_message: string | null }

export default function PortalHome() {
  const userId = useSession()?.user.id;
  const [orders, setOrders] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    void supabase.from("orders").select("id,order_number,service_type,business_name,state,status,payment_status,amount,created_at,client_message").eq("user_id", userId).order("created_at", { ascending: false })
      .then(({ data, error: loadError }) => { if (loadError) setError("Your orders could not be loaded. Please refresh the page."); else setOrders(data); });
  }, [userId]);

  const todo = orders?.filter((o) => o.status === "action_required" || (o.payment_status === "unpaid" && o.status !== "cancelled")) || [];

  return (
    <PortalLayout title="Your orders" action={<Link href="/portal/services"><Button className="bg-blue-600 hover:bg-blue-700">Order a service</Button></Link>}>
      {error && <Notice>{error}</Notice>}
      {!orders && !error && <p role="status" className="text-slate-600">Loading your orders…</p>}
      {todo.length > 0 && <div className="mb-5"><Notice tone="info">{todo.length === 1 ? `${todo[0].service_type} is waiting for you.` : `${todo.length} orders are waiting for you.`} Open it to pay or to see what we need.</Notice></div>}
      {orders?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-lg font-bold">No orders yet</h2>
          <p className="mt-1 text-slate-600">Form a company, renew one or get a tax filing done.</p>
          <Link href="/portal/services" className="mt-5 inline-block"><Button className="bg-blue-600 hover:bg-blue-700">See services</Button></Link>
        </div>
      )}
      <ul className="space-y-3">
        {orders?.map((o) => (
          <li key={o.id}>
            <Link href={`/portal/orders/${o.id}`} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-400">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{o.service_type}</p>
                <p className="mt-0.5 truncate text-sm text-slate-600">{[o.business_name, o.state].filter(Boolean).join(", ")}</p>
                <p className="mt-0.5 text-xs text-slate-500">{o.order_number}{o.created_at && `, ${formatDate(o.created_at)}`}</p>
                <div className="mt-3 flex flex-wrap gap-2"><StatusPill value={ORDER_STATUS[o.status]} /><StatusPill value={PAYMENT_STATUS[o.payment_status]} /></div>
              </div>
              {o.payment_status !== "quote" && <span className="font-bold tabular-nums">{money(o.amount)}</span>}
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </PortalLayout>
  );
}
