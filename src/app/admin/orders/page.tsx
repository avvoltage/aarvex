import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/modules/auth/admin";
import { ORDER_STATUSES, statusLabel } from "@/modules/orders/status";

export const metadata: Metadata = { title: "Orders — Admin", robots: { index: false } };
const PAGE = 25;

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin("orders:read");
  const sp = await searchParams;
  const status = ORDER_STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const where = status ? { status } : {};
  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { payments: { select: { method: true, status: true }, take: 1 } } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const q = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); Object.entries(o).forEach(([k, v]) => v && p.set(k, v)); const s = p.toString(); return s ? `?${s}` : ""; };

  return (
    <div>
      <h1 className="mb-4 text-3xl font-extrabold">Orders</h1>
      <div className="mb-5 flex flex-wrap gap-2 text-sm">
        {[undefined, ...ORDER_STATUSES].map((s) => (
          <Link key={s ?? "all"} href={`/admin/orders${q({ status: s })}`} className={`rounded-full border px-3 py-1 ${s === status ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-border text-muted hover:text-foreground"}`}>{s ? statusLabel(s) : "All"}</Link>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[640px] text-left text-[15px]">
          <thead className="text-[13px] text-muted"><tr>{["Order", "Customer", "Total", "Payment", "Status", "Date"].map((h) => <th key={h} className="border-b border-border px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3"><Link href={`/admin/orders/${o.orderNumber}`} className="font-semibold text-accent">{o.orderNumber}</Link></td>
                <td className="px-4 py-3">{o.customerName}</td>
                <td className="px-4 py-3">{formatPrice(Number(o.total))}</td>
                <td className="px-4 py-3 text-muted">{o.payments[0] ? `${statusLabel(o.payments[0].method.replace(/_/g, " "))} · ${statusLabel(o.payments[0].status)}` : "—"}</td>
                <td className="px-4 py-3">{statusLabel(o.status)}</td>
                <td className="px-4 py-3 text-muted">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
              </tr>
            ))}
            {!orders.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <p className="mt-4 flex items-center justify-center gap-4 text-sm">
          {page > 1 && <Link className="text-accent" href={`/admin/orders${q({ status, page: String(page - 1) })}`}>Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="text-accent" href={`/admin/orders${q({ status, page: String(page + 1) })}`}>Next</Link>}
        </p>
      )}
    </div>
  );
}
