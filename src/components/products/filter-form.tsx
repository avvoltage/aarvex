import { SORTS, type ListParams } from "@/modules/products/schemas";
import { Button } from "@/components/ui/button";

const SORT_LABELS: Record<(typeof SORTS)[number], string> = {
  featured: "Featured", newest: "Newest", popular: "Most popular",
  price_asc: "Price: low to high", price_desc: "Price: high to low", rating: "Customer rating",
};

interface Props {
  params: ListParams;
  action: string;
  categories?: { slug: string; name: string }[]; // omitted on a category page
  brands: { slug: string; name: string }[];
}

const input = "h-11 w-full rounded-[10px] border border-border bg-background px-3 outline-none focus:border-accent";

/** A plain GET form: filters live in the URL, so results can be shared and indexed, and it works without JavaScript. */
export function FilterForm({ params, action, categories, brands }: Props) {
  return (
    <form action={action} method="get" className="grid gap-5 rounded-2xl border border-border bg-surface p-5">
      {params.q && <input type="hidden" name="q" value={params.q} />}

      <fieldset>
        <legend className="mb-2 font-heading text-sm font-bold">Sort by</legend>
        <select name="sort" defaultValue={params.sort} className={input} aria-label="Sort products">
          {SORTS.map((s) => <option key={s} value={s}>{SORT_LABELS[s]}</option>)}
        </select>
      </fieldset>

      {categories && (
        <fieldset>
          <legend className="mb-2 font-heading text-sm font-bold">Category</legend>
          {categories.map((c) => (
            <label key={c.slug} className="flex cursor-pointer items-center gap-2.5 py-1 text-[15px] text-muted hover:text-foreground">
              <input type="checkbox" name="category" value={c.slug} defaultChecked={params.categories.includes(c.slug)} className="h-4 w-4 accent-accent" />
              {c.name}
            </label>
          ))}
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 font-heading text-sm font-bold">Brand</legend>
        {brands.map((b) => (
          <label key={b.slug} className="flex cursor-pointer items-center gap-2.5 py-1 text-[15px] text-muted hover:text-foreground">
            <input type="checkbox" name="brand" value={b.slug} defaultChecked={params.brands.includes(b.slug)} className="h-4 w-4 accent-accent" />
            {b.name}
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-heading text-sm font-bold">Price (৳)</legend>
        <div className="flex gap-2">
          <input name="minPrice" type="number" min={0} inputMode="numeric" placeholder="Min" defaultValue={params.minPrice} aria-label="Minimum price" className={input} />
          <input name="maxPrice" type="number" min={0} inputMode="numeric" placeholder="Max" defaultValue={params.maxPrice} aria-label="Maximum price" className={input} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-heading text-sm font-bold">Availability and rating</legend>
        <label className="mb-2 flex cursor-pointer items-center gap-2.5 text-[15px] text-muted hover:text-foreground">
          <input type="checkbox" name="inStock" value="1" defaultChecked={params.inStock} className="h-4 w-4 accent-accent" />
          In stock only
        </label>
        <select name="rating" defaultValue={params.minRating ?? ""} className={input} aria-label="Minimum rating">
          <option value="">Any rating</option>
          <option value="4">4 stars and up</option>
          <option value="3">3 stars and up</option>
        </select>
      </fieldset>

      <div className="flex gap-2">
        <Button type="submit" size="sm" className="flex-1">Apply filters</Button>
        <Button asChild type="button" variant="secondary" size="sm"><a href={action}>Clear</a></Button>
      </div>
    </form>
  );
}
