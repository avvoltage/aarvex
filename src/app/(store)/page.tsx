import { HomeView } from "@/components/home/home-view";
import { heroProducts, homeProducts, listCategories } from "@/modules/products/queries";
import { markWished } from "@/modules/wishlist/queries";
import { siteUrl } from "@/lib/site-url";

// Reads live stock and prices. Add caching (revalidate) once traffic needs it.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [hero, raw, categories] = await Promise.all([heroProducts(), homeProducts(), listCategories()]);
  const [slides, best, fresh, trending] = await Promise.all([markWished(hero), markWished(raw.best), markWished(raw.new), markWished(raw.trending)]);
  const org = JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "AARVEX", url: siteUrl(), logo: `${siteUrl()}/logo.png` }).replace(/</g, "\\u003c");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: org }} />
      <HomeView slides={slides} categories={categories} groups={{ best, new: fresh, trending }} />
    </>
  );
}
