import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info/info-page";
import { buildFaq } from "@/content/faq";
import { getDeliveryInfo } from "@/modules/shipping/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers about ordering, payments, delivery, warranty, returns, stock and compatibility at AARVEX.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const groups = buildFaq(await getDeliveryInfo());

  // FAQ structured data for search engines. "<" is escaped so no text can close the script tag.
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: groups.flatMap((g) => g.items).map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  }).replace(/</g, "\\u003c");

  return (
    <InfoPage title="Frequently asked questions" intro="Quick answers about orders, payments, delivery, warranty and returns.">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      {groups.map((g) => (
        <section key={g.title} aria-labelledby={`faq-${g.title}`}>
          <h2 id={`faq-${g.title}`} className="mb-3 text-2xl font-bold">{g.title}</h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            {g.items.map((i) => (
              <details key={i.q} className="group border-b border-border last:border-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold hover:text-accent [&::-webkit-details-marker]:hidden">
                  {i.q}
                  <span aria-hidden className="text-xl text-accent transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="px-5 pb-5 text-muted">{i.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <p className="text-muted">Still need help? <Link href="/contact" className="text-accent underline">Contact us</Link>.</p>
    </InfoPage>
  );
}
