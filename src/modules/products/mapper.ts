import type { ProductSummary } from "@/types/product";

interface Row {
  id: string;
  slug: string;
  name: string;
  price: { toString(): string } | number;
  regularPrice: { toString(): string } | number | null;
  ratingAverage: { toString(): string } | number;
  brand: { name: string };
  category: { slug: string; name?: string };
  inventory: { available: number; reserved: number } | null;
  images: { url: string }[];
}

/** Converts a database row (with Decimal values) into the plain object the UI uses. */
export function toSummary(row: Row): ProductSummary {
  const regular = row.regularPrice === null ? undefined : Number(row.regularPrice);
  const price = Number(row.price);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand.name,
    category: row.category.slug,
    categoryName: row.category.name,
    price,
    regularPrice: regular !== undefined && regular > price ? regular : undefined,
    rating: Number(row.ratingAverage),
    inStock: !!row.inventory && row.inventory.available - row.inventory.reserved > 0,
    imageUrl: row.images[0]?.url,
  };
}

/** "Rafi Ahmed" -> "Rafi A." so reviews don't expose full names. */
export function displayName(name: string | null | undefined): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}
