import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ProductCard } from "@/components/products/product-card";
import { db } from "@/lib/db";
import { toSummary } from "@/modules/products/mapper";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  const rows = await db.wishlistItem.findMany({
    where: { userId: session.user.id, product: { status: "PUBLISHED" } }, orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: { select: { name: true } }, category: { select: { slug: true } }, inventory: { select: { available: true, reserved: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } } } } },
  });
  const products = rows.map((r) => ({ ...toSummary(r.product), wished: true }));

  return (
    <main className="container py-10">
      <h1 className="mb-6 text-3xl font-extrabold">Wishlist</h1>
      {products.length ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[18px]">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">You haven’t saved anything yet. Tap the heart on a product to keep it here. <Link href="/shop" className="text-accent">Browse the shop</Link></p>
      )}
    </main>
  );
}
