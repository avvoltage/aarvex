import type { Metadata } from "next";
import Link from "next/link";
import { listCategories } from "@/modules/products/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Categories", alternates: { canonical: "/categories" } };

export default async function CategoriesPage() {
  const categories = await listCategories();
  return (
    <div className="container py-10">
      <h1 className="mb-8 text-[clamp(30px,4vw,44px)] font-extrabold">Categories</h1>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="rounded-2xl border border-border bg-surface p-6 transition hover:border-accent">
            <h2 className="text-xl font-bold">{c.name}</h2>
            <p className="mt-1 text-sm text-muted">{c.count} {c.count === 1 ? "product" : "products"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
