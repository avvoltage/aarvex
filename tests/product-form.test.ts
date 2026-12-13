import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { signParams } from "@/lib/cloudinary";
import { parseSpecs, productFormSchema, type AttributeDef } from "@/modules/admin/product-schema";
import { slugify } from "@/modules/products/slug";

const base = { name: "Nova X1 Wireless Headphones", sku: "nv-x1-blk", slug: "nova-x1", categoryId: "c1", brandId: "b1", price: "4990", warrantyMonths: "12", condition: "NEW", status: "DRAFT" };

describe("slugify", () => {
  it("makes clean web addresses", () => {
    expect(slugify("Nova X1 Wireless Headphones!")).toBe("nova-x1-wireless-headphones");
    expect(slugify("Tom & Jerry's  Mouse")).toBe("tom-and-jerry-s-mouse");
    expect(slugify("  Café Ünïcode  ")).toBe("cafe-unicode");
    expect(slugify("???")).toBe("");
  });
});

describe("productFormSchema", () => {
  it("accepts a valid product and cleans the values", () => {
    const r = productFormSchema.parse({ ...base, regularPrice: "6490.5", isFeatured: "on" });
    expect(r).toMatchObject({ sku: "NV-X1-BLK", price: "4990.00", regularPrice: "6490.50", isFeatured: true, warrantyMonths: 12, initialStock: 0, images: [] });
  });
  it("treats empty optional fields as missing", () => {
    const r = productFormSchema.parse({ ...base, regularPrice: "", model: "", description: " ", newBrand: "" });
    expect(r.regularPrice).toBeUndefined();
    expect(r.model).toBeUndefined();
    expect(r.isFeatured).toBe(false);
  });
  it("rejects a regular price below the selling price", () => {
    const r = productFormSchema.safeParse({ ...base, regularPrice: "3000" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path[0]).toBe("regularPrice");
  });
  it("needs a brand, either chosen or new", () => {
    expect(productFormSchema.safeParse({ ...base, brandId: "" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, brandId: "", newBrand: "Zeno" }).success).toBe(true);
  });
  it("rejects bad prices, SKUs, slugs and negative warranty", () => {
    for (const bad of [{ price: "-5" }, { price: "12.345" }, { price: "abc" }, { sku: "a b" }, { slug: "Has Spaces" }, { warrantyMonths: "-1" }]) {
      expect(productFormSchema.safeParse({ ...base, ...bad }).success).toBe(false);
    }
  });
  it("parses the image list and caps it at 8", () => {
    const img = { url: "https://res.cloudinary.com/x/a.jpg", publicId: "aarvex/products/a" };
    expect(productFormSchema.parse({ ...base, images: JSON.stringify([img]) }).images).toHaveLength(1);
    expect(productFormSchema.safeParse({ ...base, images: JSON.stringify(Array(9).fill(img)) }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...base, images: "not json" }).success).toBe(false);
  });
});

describe("parseSpecs", () => {
  const attrs: AttributeDef[] = [
    { id: "a1", label: "Driver size", type: "NUMBER", options: null },
    { id: "a2", label: "Hot-swappable", type: "BOOLEAN", options: null },
    { id: "a3", label: "Layout", type: "ENUM", options: ["60%", "75%"] },
    { id: "a4", label: "Connectivity", type: "TEXT", options: null },
  ];
  const run = (v: Record<string, string>) => parseSpecs((n) => v[n], attrs);

  it("keeps filled fields, skips empty ones, and stores numbers for filtering", () => {
    const { entries, errors } = run({ spec_a1: " 40 ", spec_a2: "Yes", spec_a3: "75%", spec_a4: "" });
    expect(errors).toEqual({});
    expect(entries).toEqual([
      { attributeId: "a1", value: "40", numericValue: 40 },
      { attributeId: "a2", value: "Yes", numericValue: null },
      { attributeId: "a3", value: "75%", numericValue: null },
    ]);
  });
  it("reports values that don't fit their field type", () => {
    const { entries, errors } = run({ spec_a1: "forty", spec_a2: "Maybe", spec_a3: "100%" });
    expect(entries).toEqual([]);
    expect(Object.keys(errors).sort()).toEqual(["spec_a1", "spec_a2", "spec_a3"]);
  });
});

describe("signParams", () => {
  it("signs sorted key=value pairs followed by the secret", () => {
    const expected = createHash("sha1").update("allowed_formats=jpg,png&folder=aarvex/products&timestamp=1700000000SECRET").digest("hex");
    expect(signParams({ timestamp: 1700000000, folder: "aarvex/products", allowed_formats: "jpg,png" }, "SECRET")).toBe(expected);
  });
});
