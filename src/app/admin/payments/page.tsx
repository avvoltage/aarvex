import type { Metadata } from "next";
import Link from "next/link";
import { PaymentReviewForm } from "@/components/admin/payment-review-form";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/modules/auth/admin";
import { hasPermission } from "@/modules/auth/permissions";
import { METHOD_LABEL } from "@/modules/payments/methods";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payments — Admin", robots: { index: false } };

const TABS = [
  { key: "awaiting", label: "Awaiting verification", where: { status: "PENDING" as const } },
  { key: "verified", label: "Verified", where: { status: "SUCCESSFUL" as const } },
  { key: "rejected", label: "Rejected", where: { status: "FAILED" as const } },
  { key: "refunded", label: "Refunded", where: { status: "REFUNDED" as const } },
  { key: "all", label: "All", where: {} },
];

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const admin = await requireAdmin("payments:read");
  const canVerify = hasPermission(admin.permissions, "payments:verify");
  const canAccounts = hasPermission(admin.permissions, "settings:manage");
  const wanted = (await searchParams).tab;
  const tab = TABS.find((t) => t.key === wanted) ?? TABS[0];

  const payments = await db.payment.findMany({
    // Cash on Delivery is settled on delivery; only mobile payments need checking here.
    where: { ...tab.where, method: { not: "CASH_ON_DELIVERY" } },
    orderBy: { createdAt: tab.key === "awaiting" ? "asc" : "desc" }, take: 100,
    include: { order: { select: { orderNumber: true, customerName: true, status: true, total: true } } },
  });

  const row = "flex justify-between gap-3 py-1 text-[15px]";
  return (
    <div className="max-w-4xl">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Payments</h1>
        {canAccounts && <Link href="/admin/payments/accounts" className="rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:border-muted">Payment numbers</Link>}
      </div>
      <p className="mb-5 text-muted">Open your bKash, Nagad or Rocket app and find the transaction ID. Verify only when the transaction ID, the sender number and the amount all match.</p>

      <div className="mb-5 flex flex-wrap gap-2 text-sm">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/payments?tab=${t.key}`} className={`rounded-full border px-3 py-1 ${t.key === tab.key ? "border-accent bg-accent font-semibold text-accent-foreground" : "border-border text-muted hover:text-foreground"}`}>{t.label}</Link>
        ))}
      </div>

      <div className="grid gap-3">
        {payments.map((p) => (
          <section key={p.id} className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-sans text-base font-semibold tracking-normal"><Link href={`/admin/orders/${p.order.orderNumber}`} className="text-accent">{p.order.orderNumber}</Link> <span className="font-normal text-muted">· {p.order.customerName}</span></h2>
              <span className="rounded-full bg-elevated px-3 py-1 text-xs font-semibold">{p.status === "PENDING" ? "Awaiting" : p.status === "SUCCESSFUL" ? "Verified" : p.status === "FAILED" ? "Rejected" : p.status[0] + p.status.slice(1).toLowerCase()}</span>
            </div>
            <div className="mt-3 rounded-xl border border-border bg-background px-4 py-2">
              <p className={row}><span className="text-muted">Method</span><b>{METHOD_LABEL[p.method]}</b></p>
              <p className={row}><span className="text-muted">Amount to match</span><b className="font-heading text-xl">{formatPrice(Number(p.amount))}</b></p>
              <p className={row}><span className="text-muted">Transaction ID</span><b className="select-all font-mono">{p.transactionId ?? "—"}</b></p>
              <p className={row}><span className="text-muted">Paid from</span><b className="select-all">{p.senderNumber ?? "—"}</b></p>
              <p className={row}><span className="text-muted">Paid to</span><b className="select-all">{p.receivedAccount ?? "—"}</b></p>
              <p className={row}><span className="text-muted">Submitted</span><span>{p.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></p>
              {p.note && <p className={row}><span className="text-muted">Note</span><span>{p.note}</span></p>}
            </div>
            {canVerify && p.status === "PENDING" && <PaymentReviewForm paymentId={p.id} mode="review" />}
            {canVerify && p.status === "SUCCESSFUL" && p.order.status === "CANCELLED" && (
              <>
                <p className="mt-3 text-sm text-danger">This order was cancelled. Send the customer’s money back from your app, then record it here.</p>
                <PaymentReviewForm paymentId={p.id} mode="refund" />
              </>
            )}
          </section>
        ))}
        {!payments.length && <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">Nothing here.</p>}
      </div>
    </div>
  );
}
