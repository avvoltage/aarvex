import { formatPrice } from "@/lib/format";
import { takaOf } from "@/lib/money";
import type { Totals } from "@/modules/orders/pricing";

export function SummaryRows({ totals, shippingLabel = "Delivery" }: { totals: Totals; shippingLabel?: string }) {
  const row = "flex justify-between gap-3 py-1.5 text-[15px] text-muted";
  return (
    <div>
      <div className={row}><span>Subtotal</span><b className="font-medium text-foreground">{formatPrice(takaOf(totals.subtotalMinor))}</b></div>
      {totals.discountMinor > 0 && <div className={row}><span>Coupon discount</span><b className="font-medium text-success">−{formatPrice(takaOf(totals.discountMinor))}</b></div>}
      <div className={row}><span>{shippingLabel}</span><b className="font-medium text-foreground">{totals.shippingMinor ? formatPrice(takaOf(totals.shippingMinor)) : "Free"}</b></div>
      <div className="mt-2 flex justify-between border-t border-border pt-3.5 text-lg font-semibold">
        <span>Total</span><b className="font-heading text-[22px] font-extrabold">{formatPrice(takaOf(totals.totalMinor))}</b>
      </div>
      {totals.couponError && <p role="alert" className="mt-2 text-[13px] text-danger">{totals.couponError}</p>}
    </div>
  );
}
