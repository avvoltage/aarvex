import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { db } from "@/lib/db";
import { METHOD_LABEL, isMobileMethod } from "@/modules/payments/methods";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

// Deliberately shows no name, phone or address: anyone with the number can open this page.
export default async function OrderConfirmation({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  if (!/^AX-\d{8}$/.test(orderNumber)) notFound();
  const order = await db.order.findUnique({
    where: { orderNumber },
    select: { orderNumber: true, total: true, zone: true, items: { select: { quantity: true } }, payments: { select: { method: true, status: true }, orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order) notFound();
  const days = await db.deliveryRule.findUnique({ where: { zone: order.zone } });
  const pay = order.payments[0];
  const mobile = pay && isMobileMethod(pay.method);
  const payNote = !mobile ? "Pay when your order arrives" : pay.status === "SUCCESSFUL" ? "Payment verified" : pay.status === "FAILED" ? "Payment couldn’t be verified" : "Awaiting verification";

  return (
    <div className="container max-w-xl py-16 text-center">
      <h1 className="text-3xl font-extrabold">Thank you, your order is placed</h1>
      <p className="mt-3 font-heading text-2xl font-bold text-accent">{order.orderNumber}</p>
      <p className="mt-1 text-sm text-muted">Keep this number to track your order.</p>
      <dl className="my-8 rounded-2xl border border-border bg-surface p-5 text-left text-[15px]">
        {[
          ["Items", String(order.items.reduce((n, i) => n + i.quantity, 0))],
          ["Total", formatPrice(Number(order.total))],
          ["Payment", `${METHOD_LABEL[pay?.method ?? ""] ?? "On delivery"} · ${payNote}`],
          ["Estimated delivery", days ? `${days.minDays}–${days.maxDays} days` : "We’ll confirm by phone"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-border py-2.5 last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
        ))}
      </dl>
      <p className="mb-6 text-muted">
        {mobile ? "We’ll check your transaction and confirm your order. If anything doesn’t match we’ll let you know so you can send the correct transaction ID." : "We’ll call to confirm your order before it ships."}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/shop">Continue shopping</Link></Button>
        <Button asChild variant="secondary"><Link href="/account/orders">My orders</Link></Button>
      </div>
    </div>
  );
}
