import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, adminInput } from "@/components/admin/action-form";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission } from "@/modules/auth/permissions";
import { updateOrderStatusAction } from "@/modules/admin/actions";
import { allowedNext, statusLabel, type OrderStatus } from "@/modules/orders/status";

export const metadata: Metadata = { title: "Order — Admin", robots: { index: false } };

export default async function AdminOrder({ params }: { params: Promise<{ orderNumber: string }> }) {
  const admin = await requireAdmin("orders:read");
  const { orderNumber } = await params;
  const order = await db.order.findUnique({ where: { orderNumber }, include: { items: true, payments: true, shipments: true } });
  if (!order) notFound();
  const emails = await db.emailLog.findMany({ where: { orderId: order.id }, orderBy: { createdAt: "desc" }, take: 20 });

  const canUpdate = hasPermission(admin.permissions, "orders:update");
  const next = allowedNext(order.status as OrderStatus);
  const box = "rounded-2xl border border-border bg-surface p-5";

  return (
    <div className="max-w-4xl">
      <Link href="/admin/orders" className="text-sm text-muted hover:text-foreground">← Orders</Link>
      <h1 className="mb-1 mt-2 text-3xl font-extrabold">{order.orderNumber}</h1>
      <p className="mb-6 text-muted">Placed {order.createdAt.toLocaleString("en-GB")} · {statusLabel(order.status)}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={box}>
          <h2 className="mb-3 text-lg font-bold">Status</h2>
          {canUpdate && next.length ? (
            <ActionForm action={updateOrderStatusAction} submit="Update status">
              <input type="hidden" name="orderId" value={order.id} />
              <select name="status" aria-label="New status" className={adminInput} defaultValue={next[0]}>
                {next.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </ActionForm>
          ) : (
            <p className="text-muted">{next.length ? "Your role can view this order but not change it." : `This order is ${statusLabel(order.status)} and can’t change further.`}</p>
          )}
          <p className="mt-2 text-[13px] text-muted">Cancelling or returning an order puts its stock back.</p>
        </section>

        <section className={box}>
          <h2 className="mb-3 text-lg font-bold">Customer and delivery</h2>
          <p>{order.customerName}</p>
          <p className="text-muted">{order.customerPhone} · {order.customerEmail}</p>
          <p className="mt-2 text-muted">{order.addressLine}, {order.area}, {order.district}{order.postalCode ? ` ${order.postalCode}` : ""}</p>
          <p className="mt-2 text-muted">{order.zone === "INSIDE_DHAKA" ? "Inside Dhaka" : "Outside Dhaka"}</p>
          {order.notes && <p className="mt-2 text-muted">Note: {order.notes}</p>}
        </section>

        <section className={`${box} lg:col-span-2`}>
          <h2 className="mb-3 text-lg font-bold">Items</h2>
          {order.items.map((i) => (
            <div key={i.id} className="flex justify-between gap-3 border-b border-border py-2 text-[15px]"><span>{i.name} <span className="text-muted">({i.sku}) × {i.quantity}</span></span><b className="font-medium">{formatPrice(Number(i.lineTotal))}</b></div>
          ))}
          <div className="space-y-1 pt-3 text-[15px] text-muted">
            <p className="flex justify-between"><span>Subtotal</span><span>{formatPrice(Number(order.subtotal))}</span></p>
            {Number(order.discount) > 0 && <p className="flex justify-between"><span>Discount</span><span>−{formatPrice(Number(order.discount))}</span></p>}
            <p className="flex justify-between"><span>Delivery</span><span>{formatPrice(Number(order.shippingFee))}</span></p>
            <p className="flex justify-between text-base font-semibold text-foreground"><span>Total</span><span>{formatPrice(Number(order.total))}</span></p>
          </div>
        </section>

        <section className={box}>
          <h2 className="mb-3 text-lg font-bold">Payments</h2>
          {order.payments.map((p) => <p key={p.id} className="text-[15px] text-muted">{statusLabel(p.method.replace(/_/g, " "))}: <b className="text-foreground">{statusLabel(p.status)}</b> · {formatPrice(Number(p.amount))}</p>)}
        </section>
        <section className={box}>
          <h2 className="mb-3 text-lg font-bold">Shipments</h2>
          {order.shipments.length ? order.shipments.map((s) => <p key={s.id} className="text-[15px] text-muted">{statusLabel(s.status.replace(/_/g, " "))}{s.shippedAt && ` · shipped ${s.shippedAt.toLocaleDateString("en-GB")}`}</p>) : <p className="text-muted">Not shipped yet.</p>}
        </section>

        <section className={`${box} lg:col-span-2`}>
          <h2 className="mb-3 text-lg font-bold">Emails</h2>
          {emails.length ? emails.map((m) => (
            <p key={m.id} className="flex flex-wrap justify-between gap-2 border-b border-border py-1.5 text-[15px] last:border-0">
              <span>{m.template.replace(/_/g, " ")} <span className="text-muted">to {m.to}</span></span>
              <span className={m.status === "SENT" ? "text-success" : m.status === "FAILED" ? "text-danger" : "text-muted"}>{m.status === "SKIPPED" ? "Not sent (email not set up)" : statusLabel(m.status)} · {m.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </p>
          )) : <p className="text-muted">No emails for this order yet.</p>}
        </section>
      </div>
    </div>
  );
}
