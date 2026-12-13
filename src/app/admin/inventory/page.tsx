import type { Metadata } from "next";
import { ActionForm, adminInput } from "@/components/admin/action-form";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission } from "@/modules/auth/permissions";
import { adjustStockAction } from "@/modules/admin/actions";

export const metadata: Metadata = { title: "Inventory — Admin", robots: { index: false } };

export default async function AdminInventory() {
  const admin = await requireAdmin("inventory:read");
  const canAdjust = hasPermission(admin.permissions, "inventory:adjust");
  const rows = await db.product.findMany({
    orderBy: { name: "asc" }, take: 200, select: { id: true, name: true, sku: true, inventory: { select: { available: true, reserved: true, lowStockThreshold: true } } },
  });
  const recent = canAdjust
    ? await db.stockMovement.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { inventory: { select: { product: { select: { sku: true } } } } } })
    : [];

  return (
    <div>
      <h1 className="mb-5 text-3xl font-extrabold">Inventory</h1>
      <div className="grid gap-3">
        {rows.map((p) => {
          const a = p.inventory?.available ?? 0;
          const low = a <= (p.inventory?.lowStockThreshold ?? 5);
          return (
            <section key={p.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="font-sans text-base font-semibold tracking-normal">{p.name}</h2><p className="text-[13px] text-muted">{p.sku}{!!p.inventory?.reserved && ` · ${p.inventory.reserved} reserved`}</p></div>
                <b className={`rounded-full px-3 py-1 text-sm ${a === 0 ? "bg-danger/15 text-danger" : low ? "bg-accent/15 text-accent" : "bg-success/15 text-success"}`}>{a === 0 ? "Out of stock" : `${a} in stock`}</b>
              </div>
              {canAdjust && (
                <ActionForm action={adjustStockAction} submit="Adjust" className="mt-3">
                  <input type="hidden" name="productId" value={p.id} />
                  <input name="delta" type="number" step={1} placeholder="+10 or -2" aria-label={`Stock change for ${p.name}`} className={`${adminInput} w-28`} />
                  <input name="reason" placeholder="Reason (e.g. new shipment)" aria-label="Reason" className={`${adminInput} min-w-[200px] flex-1`} />
                </ActionForm>
              )}
            </section>
          );
        })}
      </div>
      {recent.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-bold">Recent stock changes</h2>
          <ul className="rounded-2xl border border-border bg-surface px-4 text-[15px]">
            {recent.map((m) => <li key={m.id} className="flex justify-between gap-3 border-b border-border py-2 last:border-0"><span>{m.inventory.product.sku} <span className="text-muted">{m.reason ?? m.type.toLowerCase()}</span></span><b className="font-medium">{m.quantity > 0 ? "+" : ""}{m.quantity}</b></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
