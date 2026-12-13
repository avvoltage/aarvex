import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GhostWord } from "@/components/brand/ghost-word";
import { ProductArt } from "@/components/brand/product-art";
import { formatPrice } from "@/lib/format";

export interface CategoryCard { slug: string; name: string; count: number; minPrice: number | null }

export function CategoryCards({ categories }: { categories: CategoryCard[] }) {
  const cards = categories.filter((c) => c.count > 0).slice(0, 4);
  if (!cards.length) return null;

  return (
    <section id="categories" className="py-14">
      <div className="container">
        <div className="mb-7 flex items-end justify-between gap-4">
          <h2 className="text-[clamp(26px,3.4vw,36px)] font-bold">Shop by category</h2>
          <Link href="/categories" className="whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.14em] text-accent hover:text-accent-hover">All →</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-accent/60">
              <GhostWord className="bottom-0 left-4 text-[clamp(64px,9vw,110px)]">{c.name}</GhostWord>
              <ProductArt kind={c.slug} className="pointer-events-none absolute right-1 top-1/2 h-[80%] -translate-y-1/2 transition duration-500 group-hover:scale-105 lg:-right-4 lg:h-[135%]" />
              {c.minPrice !== null && (
                <div className="relative">
                  <span className="text-[11px] text-muted">Starting from</span>
                  <p className="font-heading text-xl font-bold text-accent">{formatPrice(c.minPrice)}</p>
                </div>
              )}
              <div className="relative">
                <h3 className="font-heading text-2xl font-bold">{c.name}</h3>
                <span className="mt-3 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground">
                  <span className="grid h-7 w-7 place-items-center rounded-full border border-accent/70 text-accent transition group-hover:bg-accent group-hover:text-accent-foreground"><ArrowRight className="h-3.5 w-3.5" /></span>
                  Browse
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
