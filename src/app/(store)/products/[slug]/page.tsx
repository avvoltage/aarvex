import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/products/gallery";
import { ProductCard } from "@/components/products/product-card";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { discountPercent, formatPrice } from "@/lib/format";
import { getProductBySlug } from "@/modules/products/queries";
import { displayName } from "@/modules/products/mapper";
import { getWishlistIds, markWished } from "@/modules/wishlist/queries";
import { WishlistButton } from "@/components/products/wishlist-button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getProductBySlug((await params).slug);
  if (!data) return {};
  const { product: p } = data;
  const description = p.description?.slice(0, 160) ?? `${p.name} by ${p.brand.name}, with ${p.warrantyMonths} months warranty.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description, type: "website", images: p.images[0] ? [p.images[0].url] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const data = await getProductBySlug((await params).slug);
  if (!data) notFound();
  const { product: p } = data;
  const related = await markWished(data.related);
  const wished = (await getWishlistIds()).has(p.id);

  const price = Number(p.price);
  const regular = p.regularPrice ? Number(p.regularPrice) : undefined;
  const off = discountPercent(price, regular);
  const stock = p.inventory ? p.inventory.available - p.inventory.reserved : 0;
  const rating = Number(p.ratingAverage);

  // Structured data for search engines. "<" is escaped so no text can close the script tag.
  const jsonLd = JSON.stringify([
    {
      "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, brand: { "@type": "Brand", name: p.brand.name },
      image: p.images.map((i) => i.url), description: p.description ?? undefined,
      offers: { "@type": "Offer", priceCurrency: "BDT", price, availability: stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
      ...(p.ratingCount > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: rating, reviewCount: p.ratingCount } }),
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "/" },
        { "@type": "ListItem", position: 2, name: p.category.name, item: `/categories/${p.category.slug}` },
        { "@type": "ListItem", position: 3, name: p.name },
      ],
    },
  ]).replace(/</g, "\\u003c");

  return (
    <div className="container py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
        <Link href="/" className="hover:text-foreground">Home</Link> / <Link href={`/categories/${p.category.slug}`} className="hover:text-foreground">{p.category.name}</Link> / <span className="text-foreground">{p.name}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <Gallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} name={p.name} />

        <div>
          <span className="font-semibold text-accent">{p.brand.name}</span>
          <h1 className="mb-2.5 mt-1 text-[clamp(28px,3.6vw,40px)] font-extrabold">{p.name}</h1>
          <p className="flex flex-wrap gap-x-4 text-sm text-muted">
            {p.ratingCount > 0 && <span>★ {rating.toFixed(1)} ({p.ratingCount} {p.ratingCount === 1 ? "review" : "reviews"})</span>}
            <span>SKU: {p.sku}</span>
            {p.model && <span>Model: {p.model}</span>}
          </p>

          <div className="mb-1.5 mt-5 flex flex-wrap items-baseline gap-3">
            <b className="font-heading text-[34px] font-extrabold">{formatPrice(price)}</b>
            {regular && off > 0 && <s className="text-lg text-muted">{formatPrice(regular)}</s>}
            {off > 0 && regular && <span className="font-semibold text-success">You save {formatPrice(regular - price)}</span>}
          </div>
          <p className={stock > 0 ? "font-semibold text-success" : "font-semibold text-danger"}>
            {stock > 0 ? (stock <= 5 ? `In stock · only ${stock} left` : "In stock") : "Out of stock"}
          </p>

          <dl className="my-5 grid grid-cols-2 gap-2.5 text-sm text-muted">
            <div className="rounded-xl border border-border bg-surface p-3"><dt>Warranty</dt><dd className="font-semibold text-foreground">{p.warrantyMonths ? `${p.warrantyMonths} months` : "No warranty"}</dd></div>
            <div className="rounded-xl border border-border bg-surface p-3"><dt>Condition</dt><dd className="font-semibold capitalize text-foreground">{p.condition.toLowerCase()}</dd></div>
          </dl>

          <div className="flex items-start gap-2"><AddToCartButton productId={p.id} inStock={stock > 0} size="default" className="mt-0 flex-1" /><WishlistButton productId={p.id} name={p.name} initial={wished} className="h-12 w-12 border border-border" /></div>

          <ul className="mt-6 rounded-xl border border-border px-4 text-sm text-muted [&>li]:flex [&>li]:justify-between [&>li]:gap-3 [&>li]:border-b [&>li]:border-border [&>li]:py-2.5 [&>li:last-child]:border-0">
            <li>Delivery inside Dhaka <b className="font-medium text-foreground">1–2 days · ৳60</b></li>
            <li>Delivery outside Dhaka <b className="font-medium text-foreground">3–5 days · ৳120</b></li>
            <li>Payment <b className="text-right font-medium text-foreground">bKash, Nagad, cards, Cash on Delivery</b></li>
          </ul>
        </div>
      </div>

      {p.description && (
        <section className="mt-14 max-w-3xl">
          <h2 className="mb-3 text-2xl font-bold">Description</h2>
          <p className="whitespace-pre-line text-muted">{p.description}</p>
        </section>
      )}

      {p.specs.length > 0 && (
        <section className="mt-12 max-w-3xl">
          <h2 className="mb-3 text-2xl font-bold">Specifications</h2>
          <table className="w-full text-[15px]">
            <tbody>
              {p.specs.map((s) => (
                <tr key={s.id} className="border-b border-border">
                  <th scope="row" className="w-2/5 py-3 pr-4 text-left font-normal text-muted">{s.attribute.label}</th>
                  <td className="py-3">{s.value}{s.attribute.unit ? ` ${s.attribute.unit}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-12 max-w-3xl">
        <h2 className="mb-3 text-2xl font-bold">Reviews</h2>
        {p.reviews.length ? p.reviews.map((r) => (
          <article key={r.id} className="border-t border-border py-4">
            <p><span className="tracking-widest text-accent">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <span className="ml-2 text-[13px] font-semibold text-success">Verified purchase</span></p>
            <h3 className="mt-1 font-sans text-base font-semibold tracking-normal">{r.title}</h3>
            <p className="text-[13px] text-muted">{displayName(r.user.name)} · {r.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
            <p className="mt-2 text-muted">{r.body}</p>
          </article>
        )) : <p className="text-muted">No reviews yet. Only customers with a delivered order can review this product.</p>}
      </section>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold">Related products</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-[18px]">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
