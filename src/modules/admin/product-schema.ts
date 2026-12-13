import { z } from "zod";

const money = z.string().trim().regex(/^\d{1,9}(\.\d{1,2})?$/, "Enter an amount like 4990 or 4990.50.").transform((v) => Number(v).toFixed(2));
const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

export const imageSchema = z.object({
  url: z.string().url().max(500),
  publicId: z.string().min(1).max(300),
  alt: z.string().trim().max(160).optional().transform((v) => v || undefined),
});
export type ProductImageInput = z.infer<typeof imageSchema>;
export const MAX_IMAGES = 8;

export const productFormSchema = z.object({
  productId: z.string().max(40).optional().transform((v) => v || undefined),
  name: z.string().trim().min(3, "Enter the product name (at least 3 characters).").max(120),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{1,39}$/, "SKU: 2–40 letters, numbers, dots or dashes."),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes.").max(120),
  model: optionalText(80),
  description: optionalText(5000),
  categoryId: z.string().min(1, "Choose a category.").max(40),
  brandId: z.string().max(40).optional().transform((v) => v || undefined),
  newBrand: optionalText(60),
  price: money,
  regularPrice: z.string().trim().optional().transform((v) => v || undefined).pipe(money.optional()),
  warrantyMonths: z.coerce.number().int("Whole months only.").min(0).max(120),
  condition: z.enum(["NEW", "REFURBISHED", "USED"]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  isFeatured: z.string().optional().transform((v) => v === "on"),
  initialStock: z.coerce.number().int("Whole units only.").min(0).max(100000).default(0),
  images: z.string().default("[]").transform((v, ctx) => {
    try {
      const r = z.array(imageSchema).max(MAX_IMAGES, `At most ${MAX_IMAGES} images.`).safeParse(JSON.parse(v));
      if (r.success) return r.data;
      ctx.addIssue({ code: "custom", message: r.error.issues[0]?.message ?? "Invalid images." });
    } catch {
      ctx.addIssue({ code: "custom", message: "Invalid images." });
    }
    return z.NEVER;
  }),
}).superRefine((v, ctx) => {
  if (!v.brandId && !v.newBrand) ctx.addIssue({ code: "custom", path: ["brandId"], message: "Choose a brand or add a new one." });
  if (v.regularPrice && Number(v.regularPrice) < Number(v.price)) {
    ctx.addIssue({ code: "custom", path: ["regularPrice"], message: "The regular price can’t be lower than the selling price." });
  }
});

export interface AttributeDef {
  id: string;
  label: string;
  type: "TEXT" | "NUMBER" | "BOOLEAN" | "ENUM";
  options: unknown;
}

export interface SpecEntry { attributeId: string; value: string; numericValue: number | null }

/** Reads the "spec_<attributeId>" fields for one category. Empty fields are skipped; bad values come back as errors. */
export function parseSpecs(get: (name: string) => string | null | undefined, attrs: AttributeDef[]) {
  const entries: SpecEntry[] = [];
  const errors: Record<string, string> = {};
  for (const a of attrs) {
    const value = (get(`spec_${a.id}`) ?? "").trim();
    if (!value) continue;
    const key = `spec_${a.id}`;
    if (value.length > 200) { errors[key] = `${a.label} is too long.`; continue; }
    if (a.type === "NUMBER") {
      if (!/^-?\d+(\.\d+)?$/.test(value)) { errors[key] = `${a.label} must be a number.`; continue; }
      entries.push({ attributeId: a.id, value, numericValue: Number(value) });
    } else if (a.type === "BOOLEAN") {
      if (value !== "Yes" && value !== "No") { errors[key] = `${a.label}: choose Yes or No.`; continue; }
      entries.push({ attributeId: a.id, value, numericValue: null });
    } else if (a.type === "ENUM") {
      const opts = Array.isArray(a.options) ? (a.options as unknown[]).map(String) : [];
      if (!opts.includes(value)) { errors[key] = `${a.label}: choose one of the listed options.`; continue; }
      entries.push({ attributeId: a.id, value, numericValue: null });
    } else {
      entries.push({ attributeId: a.id, value, numericValue: null });
    }
  }
  return { entries, errors };
}
