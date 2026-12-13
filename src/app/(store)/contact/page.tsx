import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage, Section } from "@/components/info/info-page";
import { STORE, hasContactDetails } from "@/constants/store-info";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Contact AARVEX for help with orders, payments, delivery, warranty and returns.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const rows: [string, React.ReactNode][] = [
    ...(STORE.supportPhone ? [["Phone", <a key="p" href={`tel:${STORE.supportPhone.replace(/\s/g, "")}`}>{STORE.supportPhone}</a>] as [string, React.ReactNode]] : []),
    ...(STORE.supportEmail ? [["Email", <a key="e" href={`mailto:${STORE.supportEmail}`}>{STORE.supportEmail}</a>] as [string, React.ReactNode]] : []),
    ...(STORE.supportHours ? [["Hours", STORE.supportHours] as [string, React.ReactNode]] : []),
    ...(STORE.address ? [["Address", STORE.address] as [string, React.ReactNode]] : []),
  ];
  return (
    <InfoPage title="Contact us" intro="Help with an order, a payment, delivery, a warranty claim or a return.">
      <Section title="Get in touch">
        {hasContactDetails() ? (
          <dl className="overflow-hidden rounded-2xl border border-border bg-surface text-[15px]">
            {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-3 border-b border-border px-5 py-3 last:border-0"><dt>{k}</dt><dd className="font-medium text-foreground [&_a]:text-accent">{v}</dd></div>)}
          </dl>
        ) : <p>Our contact details are being set up. Please check back soon.</p>}
      </Section>
      <Section title="To help us help you faster">
        <ul>
          <li>Have your <b>order number</b> ready (it looks like AX-12345678).</li>
          <li>For payment questions, include the <b>transaction ID</b> and the number you paid from.</li>
          <li>For a faulty product, include a short description or a photo.</li>
        </ul>
        <p>Many answers are in the <Link href="/faq">FAQ</Link>.</p>
      </Section>
    </InfoPage>
  );
}
