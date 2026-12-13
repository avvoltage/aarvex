import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { PaymentResubmitForm } from "@/components/account/payment-resubmit-form";
import { METHOD_LABEL, isMobileMethod } from "@/modules/payments/methods";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My orders", robots: { index: false } };

const STATUS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
const label = (s: string) => s[0] + s.slice(1).toLowerCase();

export default async function OrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  // Only this customer's orders: the filter is on the server, not in the page.
  const orders = await db.order.findMany({
    where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, take: 50,
    include: { items: true, payments: { select: { method: true, status: true, note: true }, orderBy: { createdAt: "desc" }, take: 1 } },
  });

  return (
    <main className="container max-w-3xl py-12">
      <Link href="/account" className="text-sm text-muted hover:text-foreground">← My account</Link>
      <h1 className="mb-6 mt-2 text-3xl font-extrabold">My orders</h1>
      {!orders.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">No orders yet. <Link href="/shop" className="text-accent">Start shopping</Link></p>}
      <div className="grid gap-4">
        {orders.map((o) => {
          const step = STATUS.indexOf(o.status);
          return (
            <section key={o.id} className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h2 className="font-sans text-base font-semibold tracking-normal">{o.orderNumber}</h2><p className="text-[13px] text-muted">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {formatPrice(Number(o.total))}</p></div>
                <span className="rounded-full bg-elevated px-3 py-1 text-xs font-semibold">{label(o.status)}</span>
              </div>
              {step >= 0 && (
                <ol className="my-4 grid grid-cols-5 gap-1 text-center text-[11px] text-muted" aria-label="Order progress">
                  {STATUS.map((s, i) => <li key={s} className={i <= step ? "border-t-2 border-accent pt-1.5 text-foreground" : "border-t-2 border-border pt-1.5"}>{label(s)}</li>)}
                </ol>
              )}
              {(() => {
                const pay = o.payments[0];
                if (!pay || !isMobileMethod(pay.method)) return null;
                const text = pay.status === "SUCCESSFUL" ? "Payment verified" : pay.status === "FAILED" ? "We couldn’t verify your payment" : pay.status === "REFUNDED" ? "Payment refunded" : pay.status === "CANCELLED" ? "Payment cancelled" : "Payment awaiting verification";
                return (
                  <div className="my-3 rounded-xl border border-border bg-background p-3 text-sm">
                    <p><b>{METHOD_LABEL[pay.method]}</b> · <span className={pay.status === "SUCCESSFUL" ? "text-success" : pay.status === "FAILED" ? "text-danger" : "text-muted"}>{text}</span></p>
                    {pay.status === "FAILED" && o.status === "PENDING" && (
                      <>
                        {pay.note && <p className="mt-1 text-muted">Reason: {pay.note}</p>}
                        <p className="mt-1 text-muted">Send the correct details and we’ll check again.</p>
                        <PaymentResubmitForm orderId={o.id} />
                      </>
                    )}
                  </div>
                );
              })()}
              <ul className="mt-2 text-[15px] text-muted">
                {o.items.map((i) => <li key={i.id} className="flex justify-between gap-3 border-t border-border py-2"><span>{i.name} × {i.quantity}</span><b className="font-medium text-foreground">{formatPrice(Number(i.lineTotal))}</b></li>)}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
