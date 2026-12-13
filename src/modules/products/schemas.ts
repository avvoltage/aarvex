import { z } from "zod";

export const SORTS = ["featured", "newest", "popular", "price_asc", "price_desc", "rating"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

export interface ListParams {
  q: string;
  categories: string[];
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  onSale: boolean;
  minRating?: number;
  sort: Sort;
  page: number;
}

export type RawParams = Record<string, string | string[] | undefined>;

const all = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const slugList = (v: string | string[] | undefined) =>
  all(v).filter((s) => /^[a-z0-9-]{1,60}$/.test(s)).slice(0, 20);
const money = (v: string | string[] | undefined) => {
  const raw = all(v)[0];
  if (raw === undefined || raw.trim() === "") return undefined; // missing means "no filter", not 0
  const r = z.coerce.number().int().min(0).max(10_000_000).safeParse(raw);
  return r.success ? r.data : undefined;
};

/** Turns untrusted URL query values into safe listing parameters. Bad values fall back to defaults. */
export function parseListParams(sp: RawParams): ListParams {
  const rating = money(sp.rating);
  return {
    q: z.string().trim().max(100).catch("").parse(all(sp.q)[0] ?? ""),
    categories: slugList(sp.category),
    brands: slugList(sp.brand),
    minPrice: money(sp.minPrice),
    maxPrice: money(sp.maxPrice),
    inStock: all(sp.inStock)[0] === "1",
    onSale: all(sp.sale)[0] === "1",
    minRating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
    sort: z.enum(SORTS).catch("featured").parse(all(sp.sort)[0]),
    page: z.coerce.number().int().min(1).max(500).catch(1).parse(all(sp.page)[0] ?? 1),
  };
}

/** Prisma orderBy for each sort option. */
export function orderByFor(sort: Sort) {
  switch (sort) {
    case "newest": return [{ createdAt: "desc" as const }];
    case "popular": return [{ soldCount: "desc" as const }, { createdAt: "desc" as const }];
    case "price_asc": return [{ price: "asc" as const }];
    case "price_desc": return [{ price: "desc" as const }];
    case "rating": return [{ ratingAverage: "desc" as const }, { ratingCount: "desc" as const }];
    default: return [{ isFeatured: "desc" as const }, { soldCount: "desc" as const }, { createdAt: "desc" as const }];
  }
}

/** Builds a listing URL query string, keeping current filters and applying overrides. */
export function buildQuery(p: ListParams, overrides: Partial<Record<string, string | undefined>> = {}) {
  const qs = new URLSearchParams();
  const set = (k: string, v?: string | number) => v !== undefined && v !== "" && qs.set(k, String(v));
  set("q", p.q);
  p.categories.forEach((c) => qs.append("category", c));
  p.brands.forEach((b) => qs.append("brand", b));
  set("minPrice", p.minPrice);
  set("maxPrice", p.maxPrice);
  if (p.inStock) qs.set("inStock", "1");
  if (p.onSale) qs.set("sale", "1");
  set("rating", p.minRating);
  if (p.sort !== "featured") qs.set("sort", p.sort);
  if (p.page > 1) qs.set("page", String(p.page));
  for (const [k, v] of Object.entries(overrides)) v === undefined ? qs.delete(k) : qs.set(k, v);
  const s = qs.toString();
  return s ? `?${s}` : "";
}
