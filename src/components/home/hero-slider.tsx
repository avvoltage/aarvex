"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { GhostWord } from "@/components/brand/ghost-word";
import { ProductArt } from "@/components/brand/product-art";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import type { ProductSummary } from "@/types/product";

const pad = (n: number) => String(n).padStart(2, "0");

/** Big featured-product panel with arrows and a counter. Without products it shows a welcome message instead. */
export function HeroSlider({ slides }: { slides: ProductSummary[] }) {
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const n = slides.length;
  const go = (d: number) => setI((c) => (c + d + n) % n);
  const s = slides[i];

  const arrow = "grid h-10 w-10 place-items-center rounded-full border border-border text-muted transition hover:border-accent hover:text-accent";

  return (
    <section
      aria-roledescription="carousel" aria-label="Featured gadgets" tabIndex={n > 1 ? 0 : undefined}
      onKeyDown={(e) => { if (n > 1 && e.key === "ArrowRight") go(1); if (n > 1 && e.key === "ArrowLeft") go(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (n > 1 && touch.current !== null) { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); } touch.current = null; }}
      className="container pt-6 outline-none"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        <span aria-hidden className="absolute left-0 top-1/2 h-28 w-1.5 -translate-y-1/2 bg-accent" />
        <span aria-hidden className="absolute left-5 top-1/2 hidden -translate-y-1/2 text-[10px] font-semibold uppercase tracking-[0.35em] text-muted [writing-mode:vertical-rl] sm:block" style={{ transform: "translateY(-50%) rotate(180deg)" }}>
          Welcome to Aarvex gadgets
        </span>
        <GhostWord className="bottom-2 left-6 text-[clamp(110px,24vw,330px)] sm:left-12">{s ? (s.categoryName ?? s.category) : "Aarvex"}</GhostWord>

        <div key={s?.id ?? "welcome"} className="relative grid min-h-[520px] animate-slide-in items-center gap-6 px-6 pb-24 pt-10 sm:px-14 lg:grid-cols-[1fr_1.1fr] lg:px-20 lg:pb-20">
          <div>
            {s ? (
              <>
                <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-muted">{s.categoryName ?? s.category} — {s.brand}</p>
                <h1 className="font-heading text-[clamp(34px,5.2vw,60px)] font-extrabold leading-[1.05]">{s.name}</h1>
                <p className="mt-6 flex flex-wrap items-baseline gap-4">
                  {s.regularPrice && <s className="font-heading text-xl text-muted">{formatPrice(s.regularPrice)}</s>}
                  <b className="font-heading text-3xl font-bold text-accent">{formatPrice(s.price)}</b>
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                  <AddToCartButton variant="circle" label="Add to cart" productId={s.id} inStock={s.inStock} />
                  <Link href={`/products/${s.slug}`} className="text-[12px] font-semibold uppercase tracking-[0.14em] text-muted transition hover:text-foreground">View details →</Link>
                </div>
              </>
            ) : (
              <>
                <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-muted">Gadgets &amp; tech accessories</p>
                <h1 className="font-heading text-[clamp(34px,5.2vw,60px)] font-extrabold leading-[1.05]">Power your next <span className="text-accent">experience.</span></h1>
                <p className="mt-5 max-w-[44ch] text-lg text-muted">Headphones, keyboards, mice and smart gadgets for gamers, creators and everyday carry. Delivered across Bangladesh.</p>
                <div className="mt-8"><Button asChild><Link href="/shop">Shop gadgets</Link></Button></div>
              </>
            )}
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[460px] lg:max-w-none">
            {s?.imageUrl ? (
              <Image src={s.imageUrl} alt={s.name} fill priority sizes="(min-width:1024px) 45vw, 90vw" className="object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.55)]" />
            ) : (
              <ProductArt kind={s?.category ?? "headphones"} className="h-full w-full drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" />
            )}
          </div>
        </div>

        {n > 1 && (
          <>
            <div className="absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
              <button type="button" onClick={() => go(1)} aria-label="Next product" className={arrow}><ChevronRight className="h-5 w-5" /></button>
              <button type="button" onClick={() => go(-1)} aria-label="Previous product" className={arrow}><ChevronLeft className="h-5 w-5" /></button>
            </div>
            <div className="absolute inset-x-6 bottom-6 flex items-center justify-end gap-4 sm:inset-x-14 lg:right-20" aria-live="polite">
              <button type="button" onClick={() => go(-1)} aria-label="Previous product" className={`${arrow} lg:hidden`}><ChevronLeft className="h-5 w-5" /></button>
              <span className="font-heading text-sm font-bold text-accent">{pad(i + 1)}</span>
              <span aria-hidden className="h-px w-16 bg-border sm:w-24" />
              <span className="font-heading text-sm font-bold text-muted">{pad(n)}</span>
              <button type="button" onClick={() => go(1)} aria-label="Next product" className={`${arrow} lg:hidden`}><ChevronRight className="h-5 w-5" /></button>
            </div>
          </>
        )}
        <a href="#categories" aria-label="Scroll to categories" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-muted transition hover:text-accent lg:block"><ChevronDown className="h-6 w-6" /></a>
      </div>
    </section>
  );
}
