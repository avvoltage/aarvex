import { CategoryCards, type CategoryCard } from "@/components/home/category-cards";
import { Deals } from "@/components/home/deals";
import { FeaturedProducts } from "@/components/home/featured-products";
import { HeroSlider } from "@/components/home/hero-slider";
import { Newsletter } from "@/components/home/newsletter";
import { WhyChoose } from "@/components/home/why-choose";
import type { ProductSummary } from "@/types/product";

export interface HomeData {
  slides: ProductSummary[];
  categories: CategoryCard[];
  groups: { best: ProductSummary[]; new: ProductSummary[]; trending: ProductSummary[] };
}

/** The whole home page, driven only by the data passed in. */
export function HomeView({ slides, categories, groups }: HomeData) {
  return (
    <>
      <HeroSlider slides={slides} />
      <CategoryCards categories={categories} />
      <FeaturedProducts products={groups} />
      <Deals />
      <WhyChoose />
      <Newsletter />
    </>
  );
}
