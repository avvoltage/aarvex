import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/modules/auth/admin";
import { loadFormOptions } from "../form-options";

export const metadata: Metadata = { title: "New product — Admin", robots: { index: false } };

export default async function NewProduct() {
  await requireAdmin("products:write");
  const { categories, brands } = await loadFormOptions();
  return (
    <div>
      <h1 className="mb-6 text-3xl font-extrabold">New product</h1>
      <ProductForm
        categories={categories} brands={brands}
        initial={{ name: "", sku: "", slug: "", model: "", description: "", categoryId: "", brandId: "", price: "", regularPrice: "", warrantyMonths: "0", condition: "NEW", status: "DRAFT", isFeatured: false, images: [], specs: {} }}
      />
    </div>
  );
}
