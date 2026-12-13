import { describe, expect, it } from "vitest";
import { buildQuery, orderByFor, parseListParams } from "@/modules/products/schemas";
import { displayName, toSummary } from "@/modules/products/mapper";

describe("parseListParams", () => {
  it("uses safe defaults for an empty query", () => {
    const p = parseListParams({});
    expect(p).toMatchObject({ q: "", categories: [], brands: [], inStock: false, sort: "featured", page: 1 });
    expect(p.minPrice).toBeUndefined();
  });

  it("accepts valid filters, including repeated values", () => {
    const p = parseListParams({ category: ["mice", "keyboards"], brand: "zeno", minPrice: "1000", maxPrice: "5000", inStock: "1", rating: "4", sort: "price_asc", page: "2" });
    expect(p).toMatchObject({ categories: ["mice", "keyboards"], brands: ["zeno"], minPrice: 1000, maxPrice: 5000, inStock: true, minRating: 4, sort: "price_asc", page: 2 });
  });

  it("falls back instead of trusting bad input", () => {
    const p = parseListParams({ sort: "drop table", page: "-5", minPrice: "abc", rating: "99", category: "Bad Slug!", q: "x".repeat(300) });
    expect(p).toMatchObject({ sort: "featured", page: 1, categories: [], q: "" });
    expect(p.minPrice).toBeUndefined();
    expect(p.minRating).toBeUndefined();
  });

  it("trims the search text", () => {
    expect(parseListParams({ q: "  nova  " }).q).toBe("nova");
  });
});

describe("buildQuery", () => {
  it("keeps filters and applies overrides", () => {
    const p = parseListParams({ q: "mouse", brand: "zeno", sort: "newest" });
    expect(buildQuery(p, { page: "3" })).toBe("?q=mouse&brand=zeno&sort=newest&page=3");
    expect(buildQuery(p, { page: undefined })).toBe("?q=mouse&brand=zeno&sort=newest");
  });
  it("returns an empty string with no filters", () => {
    expect(buildQuery(parseListParams({}))).toBe("");
  });
});

describe("orderByFor", () => {
  it("sorts by price in both directions", () => {
    expect(orderByFor("price_asc")).toEqual([{ price: "asc" }]);
    expect(orderByFor("price_desc")).toEqual([{ price: "desc" }]);
  });
});

describe("toSummary", () => {
  const row = { id: "1", slug: "x", name: "X", price: "4990.00", regularPrice: "6490.00", ratingAverage: "4.60",
    brand: { name: "Nova" }, category: { slug: "headphones" }, inventory: { available: 5, reserved: 2 }, images: [{ url: "u" }] };

  it("converts Decimal-like values to numbers", () => {
    expect(toSummary(row)).toMatchObject({ price: 4990, regularPrice: 6490, rating: 4.6, brand: "Nova", imageUrl: "u", inStock: true });
  });
  it("carries the category name for display", () => {
    expect(toSummary({ ...row, category: { slug: "headphones", name: "Headphones" } }).categoryName).toBe("Headphones");
    expect(toSummary(row).categoryName).toBeUndefined();
  });
  it("treats fully reserved stock as out of stock", () => {
    expect(toSummary({ ...row, inventory: { available: 2, reserved: 2 } }).inStock).toBe(false);
    expect(toSummary({ ...row, inventory: null }).inStock).toBe(false);
  });
  it("drops a regular price that isn't higher than the price", () => {
    expect(toSummary({ ...row, regularPrice: "4990.00" }).regularPrice).toBeUndefined();
    expect(toSummary({ ...row, regularPrice: null }).regularPrice).toBeUndefined();
  });
});

describe("displayName", () => {
  it("shortens full names", () => {
    expect(displayName("Rafi Ahmed")).toBe("Rafi A.");
    expect(displayName("Tasnim")).toBe("Tasnim");
    expect(displayName(null)).toBe("Customer");
  });
});
