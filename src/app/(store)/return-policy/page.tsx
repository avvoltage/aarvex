import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage, Section } from "@/components/info/info-page";
import { STORE } from "@/constants/store-info";

export const metadata: Metadata = {
  title: "Return and Refund Policy",
  description: "How to return a product to AARVEX and how refunds are paid.",
  alternates: { canonical: "/return-policy" },
};

export default function ReturnPolicy() {
  return (
    <InfoPage title="Return and Refund Policy" intro={`You can ask to return a product within ${STORE.returnWindowDays} days of delivery.`}>
      <Section title="What can be returned">
        <ul>
          <li>Products that arrived <b>faulty, damaged or different from what you ordered</b>.</li>
          <li>Products you simply changed your mind about, if they are <b>unused, undamaged and in the original packaging</b> with all accessories and documents.</li>
        </ul>
        <p>Products with a manufacturer warranty that develop a fault later are handled under the product’s warranty. The warranty period is shown on each product page.</p>
      </Section>
      <Section title="How to request a return">
        <ul>
          <li><Link href="/contact">Contact us</Link> within {STORE.returnWindowDays} days of delivery with your order number and the reason.</li>
          <li>For a faulty or wrong item, include a photo or short description of the problem.</li>
          <li>Wait for our reply before sending anything. We’ll explain how to send the product back.</li>
          <li>Keep the product and its packaging safe until the return is arranged.</li>
        </ul>
      </Section>
      <Section title="Refunds">
        <ul>
          <li>We check the returned product when it reaches us. Refunds are made <b>{STORE.refundTime}</b> after that.</li>
          <li><b>Paid by bKash, Nagad or Rocket:</b> we send the refund back to the account you paid from.</li>
          <li><b>Paid by Cash on Delivery:</b> we’ll agree a bKash, Nagad or Rocket number with you for the refund.</li>
          <li>Delivery charges are refunded when the return is because of our mistake or a faulty product.</li>
        </ul>
      </Section>
      <Section title="Cancelling an order">
        <p>An order can be cancelled before it ships. <Link href="/contact">Contact us</Link> as soon as you can. If you have already paid, we’ll refund the payment.</p>
      </Section>
      <Section title="Questions">
        <p>See the <Link href="/faq">FAQ</Link> or <Link href="/contact">contact us</Link>.</p>
      </Section>
    </InfoPage>
  );
}
