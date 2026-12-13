import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage, Section } from "@/components/info/info-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About AARVEX",
  description: "AARVEX sells premium gadgets and tech accessories in Bangladesh: headphones, keyboards, mice, speakers and more.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage title="About AARVEX" intro="Premium gadgets and tech accessories for Bangladesh. Power your next experience.">
      <Section title="What we sell">
        <p>AARVEX is an online store for the gadgets you use every day: headphones and earbuds, mechanical and gaming keyboards, mice and mousepads, speakers, microphones, gaming accessories, phone and computer accessories, and smart gadgets.</p>
        <p>We pick products for gamers, creators and everyday carry, and we show their real specifications so you can compare before you buy.</p>
      </Section>
      <Section title="How we try to make buying easier">
        <ul>
          <li><b>Clear information.</b> Every product page lists the price, stock, warranty period, condition and technical specifications.</li>
          <li><b>Pay your way.</b> Cash on Delivery, or bKash, Nagad and Rocket.</li>
          <li><b>Delivery across Bangladesh.</b> Inside and outside Dhaka, with the charge shown before you confirm.</li>
          <li><b>Honest reviews.</b> Only customers who have received a product can review it.</li>
        </ul>
      </Section>
      <Section title="Questions?">
        <p>Read the <Link href="/faq">FAQ</Link>, or <Link href="/contact">contact us</Link>. We’re happy to help you choose.</p>
      </Section>
      <div><Button asChild><Link href="/shop">Shop gadgets</Link></Button></div>
    </InfoPage>
  );
}
