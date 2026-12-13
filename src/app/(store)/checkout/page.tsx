import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { SummaryRows } from "@/components/cart/order-summary";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { takaOf } from "@/lib/money";
import { db } from "@/lib/db";
import { getCartSummary } from "@/modules/cart/cart";
import { getPaymentOptions } from "@/modules/payments/queries";
import { deliveryFeeMinor } from "@/modules/orders/pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const { lines, rules, totals, coupon } = await getCartSummary();
  if (!lines.length) redirect("/cart");
  const session = await auth();
  const paymentOptions = await getPaymentOptions();
  const saved = session?.user?.id
    ? await db.address.findMany({ where: { userId: session.user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] })
    : [];

  const zones = ["INSIDE_DHAKA", "OUTSIDE_DHAKA"] as const;
  const net = totals.subtotalMinor - totals.discountMinor;
  const fees = Object.fromEntries(zones.map((z) => [z, deliveryFeeMinor(rules[z], net)])) as Record<(typeof zones)[number], number>;
  const totalsByZone = Object.fromEntries(zones.map((z) => [z, net + fees[z]])) as Record<(typeof zones)[number], number>;
  const eta = Object.fromEntries(zones.map((z) => [z, `${rules[z].minDays}–${rules[z].maxDays} days`])) as Record<(typeof zones)[number], string>;

  return (
    <div className="container py-10">
      <h1 className="mb-1 text-[clamp(28px,3.6vw,38px)] font-extrabold">Checkout</h1>
      <p className="mb-6 text-muted">{lines.reduce((n, l) => n + l.quantity, 0)} items · subtotal {formatPrice(takaOf(totals.subtotalMinor))}{coupon && <> · coupon {coupon.code}</>} · <Link href="/cart" className="text-accent">Edit cart</Link></p>
      <CheckoutForm paymentOptions={paymentOptions} fees={fees} totalsByZone={totalsByZone} eta={eta} defaults={{ name: session?.user?.name ?? "", email: session?.user?.email ?? "" }} signedIn={!!session?.user} addresses={saved.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, district: a.district, area: a.area, line1: a.line1, postalCode: a.postalCode ?? "" }))} />
      {totals.couponError && <div className="mt-6 max-w-md rounded-2xl border border-border bg-surface p-5"><SummaryRows totals={totals} /><Button asChild variant="secondary" size="sm" className="mt-3"><Link href="/cart">Fix coupon</Link></Button></div>}
    </div>
  );
}
