import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage, Section } from "@/components/info/info-page";
import { daysText, feeText } from "@/modules/shipping/format";
import { getDeliveryInfo } from "@/modules/shipping/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Shipping and Delivery Policy",
  description: "Delivery areas, charges and times for AARVEX orders inside and outside Dhaka.",
  alternates: { canonical: "/shipping-policy" },
};

export default async function ShippingPolicy() {
  const d = await getDeliveryInfo();
  return (
    <InfoPage title="Shipping and Delivery Policy" intro="How and when your order reaches you.">
      <Section title="Delivery areas, charges and times">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface text-[15px]">
          <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-3 border-b border-border px-5 py-3 text-sm font-semibold text-foreground"><span>Area</span><span>Delivery charge</span><span>Usual time</span></div>
          <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-3 border-b border-border px-5 py-3"><b className="text-foreground">Inside Dhaka</b><span>{feeText(d.inside)}</span><span>{daysText(d.inside)}</span></div>
          <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-3 px-5 py-3"><b className="text-foreground">Outside Dhaka</b><span>{feeText(d.outside)}</span><span>{daysText(d.outside)}</span></div>
        </div>
        <p>You choose the area at checkout and see the exact charge before you place the order. Times are estimates and start once your order is confirmed. They can be longer outside Dhaka or during busy periods.</p>
      </Section>
      <Section title="From order to doorstep">
        <ul>
          <li><b>Cash on Delivery:</b> we may call to confirm your order before it ships.</li>
          <li><b>bKash, Nagad or Rocket:</b> we verify your payment first, then confirm the order. See the <Link href="/faq">FAQ</Link> for details.</li>
          <li><b>Tracking:</b> sign in and open My orders to see whether your order is Pending, Confirmed, Processing, Shipped or Delivered.</li>
        </ul>
      </Section>
      <Section title="When your order arrives">
        <ul>
          <li>Please keep your phone on and give an accurate address and phone number. If we can’t reach you, delivery may be delayed or the order cancelled.</li>
          <li>For Cash on Delivery, please have the exact amount ready.</li>
          <li>Check the package when you receive it. If it is damaged or something is missing, contact us the same day with your order number.</li>
        </ul>
      </Section>
      <Section title="Problems with delivery">
        <p>If your order is late or you can’t track it, <Link href="/contact">contact us</Link> with your order number and we’ll look into it.</p>
      </Section>
    </InfoPage>
  );
}
