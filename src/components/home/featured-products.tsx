"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/products/product-card";
import type { ProductSummary } from "@/types/product";

const TABS = [
  { key: "best", label: "Best sellers" },
  { key: "new", label: "New arrivals" },
  { key: "trending", label: "Trending" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function FeaturedProducts({ products }: { products: Record<TabKey, ProductSummary[]> }) {
  const [tab, setTab] = useState<TabKey>("best");
  const shown = products[tab];

  return (
    <section id="shop" className="py-14">
      <div className="container">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-border">
          <h2 className="pb-3 text-[clamp(26px,3.4vw,36px)] font-bold">Featured products</h2>
          <div role="tablist" aria-label="Product groups" className="flex gap-6">
            {TABS.map((t) => (
              <button
                key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                className={cn("-mb-px whitespace-nowrap border-b-2 pb-3 text-[12px] font-semibold uppercase tracking-[0.14em] transition", tab === t.key ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground")}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {shown.length ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[18px]">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">Products will appear here soon.</p>
        )}
      </div>
    </section>
  );
}
