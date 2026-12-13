import Image from "next/image";
import Link from "next/link";
import { GhostWord } from "@/components/brand/ghost-word";
import { ProductArt } from "@/components/brand/product-art";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { WishlistButton } from "@/components/products/wishlist-button";
import { discountPercent, formatPrice } from "@/lib/format";
import type { ProductSummary } from "@/types/product";

export function ProductCard({ product }: { product: ProductSummary }) {
  const off = discountPercent(product.price, product.regularPrice);
  const href = `/products/${product.slug}`;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-accent/60">
      <div className="relative aspect-[1/0.92] overflow-hidden bg-gradient-to-b from-card/60 to-surface">
        <GhostWord className="inset-x-0 bottom-1 text-center text-[clamp(44px,7vw,76px)]">{product.brand}</GhostWord>
        <Link href={href} aria-label={product.name} className="relative block h-full w-full">
          {product.imageUrl ? (
            <Image src={product.imageUrl} alt={product.name} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-contain p-5 transition duration-500 group-hover:scale-105" />
          ) : (
            <ProductArt kind={product.category} className="h-full w-full p-3 transition duration-500 group-hover:scale-105" />
          )}
        </Link>
        {off > 0 && <span className="absolute left-3 top-3 rounded border border-accent/70 px-2 py-0.5 text-[11px] font-bold tracking-wide text-accent">-{off}%</span>}
        <WishlistButton productId={product.id} name={product.name} initial={!!product.wished} className="absolute right-1.5 top-1.5" />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{product.brand}</span>
        <h3 className="mt-1 font-sans text-[15px] font-semibold leading-snug tracking-normal">
          <Link href={href} className="hover:text-accent">{product.name}</Link>
        </h3>
        {!product.inStock && <span className="mt-1 text-[13px] text-danger">Out of stock</span>}

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            {product.regularPrice && <s className="block text-[13px] text-muted">{formatPrice(product.regularPrice)}</s>}
            <b className="font-heading text-xl font-bold text-accent">{formatPrice(product.price)}</b>
          </div>
          <AddToCartButton variant="circle" productId={product.id} inStock={product.inStock} />
        </div>
      </div>
    </article>
  );
}
