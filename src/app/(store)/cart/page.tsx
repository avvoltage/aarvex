import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CouponForm } from "@/components/cart/coupon-form";
import { SummaryRows } from "@/components/cart/order-summary";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { takaOf } from "@/lib/money";
import { MAX_PER_LINE, getCartSummary } from "@/modules/cart/cart";
import { removeItemAction, setQuantityAction } from "@/modules/cart/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const { lines, coupon, totals, rules } = await getCartSummary();

  if (!lines.length) {
    return (
      <div className="container py-20 text-center">
        <h1 className="mb-2 text-3xl font-extrabold">Your cart is empty</h1>
        <p className="mb-6 text-muted">Add a gadget from the shop to get started.</p>
        <Button asChild><Link href="/shop">Browse the shop</Link></Button>
      </div>
    );
  }

  const free = rules.INSIDE_DHAKA.freeOverMinor;
  return (
    <div className="container py-10">
      <h1 className="mb-6 text-[clamp(28px,3.6vw,38px)] font-extrabold">Your cart</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="rounded-2xl border border-border bg-surface p-5">
          {lines.map((l) => (
            <li key={l.productId} className="grid grid-cols-[72px_1fr_auto] items-center gap-4 border-b border-border py-4 first:pt-0 last:border-0 last:pb-0">
              <div className="relative grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-xl bg-card text-xs text-muted">
                {l.imageUrl ? <Image src={l.imageUrl} alt="" fill sizes="72px" className="object-contain p-2" /> : l.brand}
              </div>
              <div>
                <Link href={`/products/${l.slug}`} className="font-semibold leading-snug hover:text-accent">{l.name}</Link>
                <p className="text-[13px] text-muted">{formatPrice(takaOf(l.unitPriceMinor))} each</p>
                {l.adjusted && <p className="text-[13px] text-danger">Only {l.available} in stock, so we lowered the quantity.</p>}
                <form action={setQuantityAction} className="mt-2 inline-flex items-center rounded-[10px] border border-border bg-card">
                  <input type="hidden" name="productId" value={l.productId} />
                  <button name="quantity" value={l.quantity - 1} aria-label={`Decrease quantity of ${l.name}`} className="h-9 w-9 text-lg hover:text-accent">−</button>
                  <output className="min-w-7 text-center text-sm font-semibold">{l.quantity}</output>
                  <button name="quantity" value={l.quantity + 1} disabled={l.quantity >= Math.min(l.available, MAX_PER_LINE)} aria-label={`Increase quantity of ${l.name}`} className="h-9 w-9 text-lg hover:text-accent disabled:opacity-40">+</button>
                </form>
              </div>
              <div className="text-right">
                <b className="block">{formatPrice(takaOf(l.unitPriceMinor * l.quantity))}</b>
                <form action={removeItemAction}>
                  <input type="hidden" name="productId" value={l.productId} />
                  <button className="mt-1 text-[13px] text-muted hover:text-danger">Remove</button>
                </form>
              </div>
            </li>
          ))}
        </ul>

        <aside className="rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-24">
          <h2 className="mb-3 text-xl font-bold">Order summary</h2>
          <SummaryRows totals={totals} shippingLabel="Delivery (inside Dhaka, estimate)" />
          {free && totals.shippingMinor > 0 && <p className="mt-2 text-[13px] text-muted">Free delivery inside Dhaka over {formatPrice(takaOf(free))}.</p>}
          <div className="my-4 border-t border-border pt-4"><CouponForm applied={coupon?.code ?? null} /></div>
          <Button asChild className="w-full"><Link href="/checkout">Go to checkout</Link></Button>
        </aside>
      </div>
    </div>
  );
}
