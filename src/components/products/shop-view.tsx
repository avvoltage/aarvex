import { ProductCard } from "@/components/products/product-card";
import { FilterForm } from "@/components/products/filter-form";
import { Pagination } from "@/components/products/pagination";
import { listBrands, listCategories, listProducts } from "@/modules/products/queries";
import type { ListParams } from "@/modules/products/schemas";
import { markWished } from "@/modules/wishlist/queries";

interface Props {
  title: string;
  intro?: string;
  basePath: string;
  params: ListParams;
  /** Set on a category page: the category is fixed, so it isn't a filter. */
  lockedCategory?: string;
  /** Set on the deals page: only discounted products. */
  onSale?: boolean;
}

/** Shared by /shop and /categories/[slug]. */
export async function ShopView({ title, intro, basePath, params, lockedCategory, onSale }: Props) {
  const effective = { ...params, ...(lockedCategory && { categories: [lockedCategory] }), ...(onSale && { onSale: true }) };
  const [{ products: raw, total, pages }, brands, categories] = await Promise.all([
    listProducts(effective),
    listBrands(),
    lockedCategory ? Promise.resolve(undefined) : listCategories(),
  ]);

  const products = await markWished(raw);
  const filters = <FilterForm params={params} action={basePath} brands={brands} categories={categories} />;

  return (
    <div className="container py-10">
      <h1 className="text-[clamp(30px,4vw,44px)] font-extrabold">{title}</h1>
      <p className="mb-8 mt-1.5 text-muted">{intro ?? `${total} ${total === 1 ? "product" : "products"}`}</p>

      <div className="grid items-start gap-8 lg:grid-cols-[260px_1fr]">
        <aside aria-label="Filters" className="lg:sticky lg:top-24">
          <details className="lg:hidden [&[open]>summary]:mb-3">
            <summary className="flex h-11 cursor-pointer items-center rounded-[10px] border border-border bg-elevated px-4 font-semibold">Filters and sorting</summary>
            {filters}
          </details>
          <div className="hidden lg:block">{filters}</div>
        </aside>

        <section aria-live="polite">
          {products.length ? (
            <>
              <p className="mb-4 text-sm text-muted">{total} {total === 1 ? "product" : "products"}{params.q && <> for “{params.q}”</>}</p>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3 lg:gap-[18px]">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              <Pagination params={params} pages={pages} basePath={basePath} />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-16 text-center">
              <h2 className="mb-2 text-2xl font-bold">No products found</h2>
              <p className="mb-4 text-muted">Try a different search, a higher price limit, or remove a filter.</p>
              <a href={basePath} className="font-semibold text-accent">Clear all filters</a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
