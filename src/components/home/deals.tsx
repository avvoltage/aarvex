import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GhostWord } from "@/components/brand/ghost-word";
import { ProductArt } from "@/components/brand/product-art";

function Panel({ ghost, kind, title, text, href, cta, hot }: { ghost: string; kind: string; title: string; text: string; href: string; cta: string; hot?: boolean }) {
  return (
    <div className={`group relative flex min-h-[260px] flex-col justify-center gap-3 overflow-hidden rounded-2xl border bg-surface p-7 sm:p-10 ${hot ? "border-accent/50" : "border-border"}`}>
      {hot && <span aria-hidden className="absolute left-0 top-1/2 h-24 w-1.5 -translate-y-1/2 bg-accent" />}
      <GhostWord className="bottom-0 left-6 text-[clamp(80px,12vw,150px)]">{ghost}</GhostWord>
      <ProductArt kind={kind} className="pointer-events-none absolute -right-16 top-1/2 h-[105%] -translate-y-1/2 opacity-30 transition duration-500 group-hover:scale-105 sm:-right-10 sm:opacity-90" />
      <h3 className="relative max-w-[13ch] text-[clamp(24px,3vw,34px)] font-bold leading-tight sm:max-w-[15ch]">{title}</h3>
      <p className="relative max-w-[26ch] text-muted">{text}</p>
      <Link href={href} className="relative mt-2 inline-flex items-center gap-3 self-start text-[12px] font-semibold uppercase tracking-[0.16em]">
        <span className="grid h-9 w-9 place-items-center rounded-full border border-accent/70 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground"><ArrowRight className="h-4 w-4" /></span>
        {cta}
      </Link>
    </div>
  );
}

export function Deals() {
  return (
    <section id="deals" className="py-14">
      <div className="container grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Panel hot ghost="Deals" kind="keyboards" title="Up to 30% off gaming gear" text="Keyboards, mice and mousepads at launch prices." href="/deals" cta="Shop the deals" />
        <Panel ghost="Earbuds" kind="earbuds" title="Earbuds from ৳990" text="True wireless, with a charging case and warranty." href="/categories/earbuds" cta="Browse earbuds" />
      </div>
    </section>
  );
}
