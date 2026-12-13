import { db } from "@/lib/db";
import type { FormCategory } from "@/components/admin/product-form";

/** Categories (with their spec fields) and brands for the product form's dropdowns. */
export async function loadFormOptions() {
  const [cats, brands] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { attributes: { orderBy: { sortOrder: "asc" } } } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const categories: FormCategory[] = cats.map((c) => ({
    id: c.id, name: c.name,
    attributes: c.attributes.map((a) => ({ id: a.id, label: a.label, type: a.type, unit: a.unit, options: Array.isArray(a.options) ? a.options.map(String) : [] })),
  }));
  return { categories, brands };
}
