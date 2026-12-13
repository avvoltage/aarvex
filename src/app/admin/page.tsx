import type { Metadata } from "next";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission } from "@/modules/auth/permissions";
import { statusLabel } from "@/modules/orders/status";

export const metadata: Metadata = { title: "Admin dashboard", robots: { index: false } };

export default async function Dashboard() {
  const admin = await requireAdmin("dashboard:read");
  const money = hasPermission(admin.permissions, "reports:read") || hasPermission(admin.permissions, "payments:read");
  const seeOrders = hasPermission(admin.permissions, "orders:read");
  const seeStock = hasPermission(admin.permissions, "inventory:read");

  const [byStatus, products, customers, revenue, days, lowRows, recent] = await Promise.all([
    seeOrders ? db.order.groupBy({ by: ["status"], _count: true }) : [],
    db.product.count(),
    hasPermission(admin.permissions, "customers:read") ? db.user.count() : null,
    money ? db.order.aggregate({ _sum: { total: true }, where: { status: "DELIVERED" } }) : null,
    money
      ? db.$queryRaw<{ day: Date; total: string }[]>`SELECT date_trunc('day', "createdAt") AS day, SUM("total")::text AS total FROM "Order" WHERE "createdAt" >= now() - interval '7 days' AND "status" NOT IN ('CANCELLED','RETURNED') GROUP BY 1 ORDER BY 1`
      : [],
    seeStock ? db.inventory.findMany({ where: { available: { lte: 20 } }, include: { product: { select: { name: true, sku: true } } }, orderBy: { available: "asc" }, take: 100 }) : [],
    seeOrders ? db.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { orderNumber: true, customerName: true, total: true, status: true } }) : [],
  ]);

  const count = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const totalOrders = byStatus.reduce((n, b) => n + b._count, 0);
  const low = lowRows.filter((i) => i.available <= i.lowStockThreshold);
  const max = Math.max(1, ...days.map((d) => Number(d.total)));

  const stats = [
    ...(money ? [["Revenue (delivered)", formatPrice(Number(revenue?._sum.total ?? 0))]] : []),
    ...(seeOrders ? [["Total orders", String(totalOrders)], ["Pending orders", String(count("PENDING"))], ["Completed", String(count("DELIVERED"))], ["Cancelled", String(count("CANCELLED"))]] : []),
    ["Products", String(products)],
    ...(customers !== null ? [["Customers", String(customers)]] : []),
    ...(seeStock ? [["Low stock", String(low.length)]] : []),
  ];

  return (
    <div>
      <h1 className="mb-6 text-3xl font-extrabold">Dashboard</h1>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-border bg-surface p-4"><b className="block font-heading text-2xl font-extrabold">{v}</b><span className="text-[13px] text-muted">{k}</span></div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        {money && (
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-4 text-lg font-bold">Order value, last 7 days</h2>
            {days.length ? (
              <div className="flex h-40 items-end gap-2" role="img" aria-label="Order value for each of the last seven days">
                {days.map((d) => (
                  <div key={String(d.day)} className="flex flex-1 flex-col items-center gap-1 text-[11px] text-muted">
                    <div className="w-full rounded-t-md bg-accent" style={{ height: `${Math.max(4, (Number(d.total) / max) * 120)}px` }} title={formatPrice(Number(d.total))} />
                    {new Date(d.day).toLocaleDateString("en-GB", { weekday: "short" })}
                  </div>
                ))}
              </div>
            ) : <p className="text-muted">No orders in the last 7 days.</p>}
            <p className="mt-3 text-xs text-muted">Excludes cancelled and returned orders.</p>
          </section>
        )}
        {seeStock && (
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-lg font-bold">Low-stock products</h2>
            {low.length ? low.map((i) => (
              <div key={i.id} className="flex justify-between gap-3 border-b border-border py-2 last:border-0 text-[15px]"><span>{i.product.name}</span><b className={i.available ? "text-accent" : "text-danger"}>{i.available ? `${i.available} left` : "Out"}</b></div>
            )) : <p className="text-muted">Everything is well stocked.</p>}
          </section>
        )}
        {seeOrders && (
          <section className="rounded-2xl border border-border bg-surface p-5 xl:col-span-2">
            <h2 className="mb-3 text-lg font-bold">Recent orders</h2>
            {recent.length ? recent.map((o) => (
              <div key={o.orderNumber} className="flex flex-wrap justify-between gap-3 border-b border-border py-2 last:border-0 text-[15px]">
                <span><b>{o.orderNumber}</b> <span className="text-muted">{o.customerName}</span></span>
                <span>{formatPrice(Number(o.total))} · <span className="text-muted">{statusLabel(o.status)}</span></span>
              </div>
            )) : <p className="text-muted">No orders yet.</p>}
          </section>
        )}
      </div>
    </div>
  );
}
