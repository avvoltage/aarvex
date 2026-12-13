export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string; // category slug
  categoryName?: string;
  price: number;
  regularPrice?: number;
  rating: number;
  inStock: boolean;
  imageUrl?: string;
  wished?: boolean;
}
