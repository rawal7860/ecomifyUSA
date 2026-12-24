import { useEffect, useState } from "react";
import PortalLayout, { Notice } from "@/components/portal/PortalLayout";
import DocumentRow from "@/components/portal/DocumentRow";
import { useSession } from "@/hooks/useSession";
import { supabase } from "@/integrations/supabase/client";
import type { OrderDocument } from "@/lib/orders";

type Row = OrderDocument & { note: string };

export default function DocumentsPage() {
  const userId = useSession()?.user.id;
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    void Promise.all([
      supabase.from("order_documents").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("orders").select("id,service_type,business_name").eq("user_id", userId),
    ]).then(([documents, orders]) => {
      if (documents.error || orders.error) { setError("Your documents could not be loaded. Please refresh the page."); return; }
      setRows((documents.data as OrderDocument[]).map((d) => {
        const order = orders.data.find((o) => o.id === d.order_id);
        return { ...d, note: order ? `${order.business_name}, ${order.service_type}` : "" };
      }));
    });
  }, [userId]);

  const sections = [
    { title: "Completed by ecomifyUSA", empty: "Finished documents, such as your formation certificate or EIN letter, will appear here.", items: rows?.filter((d) => d.kind === "delivered") },
    { title: "Uploaded by you", empty: "Files you add to an order will appear here.", items: rows?.filter((d) => d.kind === "client") },
  ];

  return (
    <PortalLayout title="Documents">
      {error && <Notice>{error}</Notice>}
      {!rows && !error && <p role="status" className="text-slate-600">Loading your documents…</p>}
      {rows && <div className="space-y-6">{sections.map((s) => (
        <section key={s.title} className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
          <h2 className="text-lg font-bold">{s.title}</h2>
          {s.items?.length ? <ul className="mt-2 divide-y divide-slate-100">{s.items.map((d) => <DocumentRow key={d.id} document={d} note={d.note} />)}</ul> : <p className="mt-2 text-sm text-slate-600">{s.empty}</p>}
        </section>
      ))}</div>}
    </PortalLayout>
  );
}
