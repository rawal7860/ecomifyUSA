export const ORDER_STATUS: Record<string, { label: string; color: string }> = {
  pending: { label: "Received", color: "bg-slate-100 text-slate-700" },
  action_required: { label: "Needs your action", color: "bg-amber-100 text-amber-900" },
  processing: { label: "In progress", color: "bg-blue-100 text-blue-800" },
  completed: { label: "Completed", color: "bg-emerald-100 text-emerald-800" },
  cancelled: { label: "Cancelled", color: "bg-slate-200 text-slate-600" },
};

export const PAYMENT_STATUS: Record<string, { label: string; color: string }> = {
  quote: { label: "Price being prepared", color: "bg-slate-100 text-slate-700" },
  unpaid: { label: "Payment due", color: "bg-red-100 text-red-800" },
  paid: { label: "Paid", color: "bg-emerald-100 text-emerald-800" },
  refunded: { label: "Refunded", color: "bg-slate-200 text-slate-600" },
};

export interface OrderDocument {
  id: string; order_id: string; kind: "client" | "delivered"; label: string; file_name: string; size_bytes: number; created_at: string;
}
