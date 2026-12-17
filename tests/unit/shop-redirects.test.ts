import { describe, expect, it } from "vitest";
import { OLD_URL_REDIRECTS } from "@/lib/redirects";
import { searchAndSort } from "@/lib/shop";

describe("old URL redirects", () => {
  it("covers every old query URL with a permanent redirect", () => {
    expect(OLD_URL_REDIRECTS).toHaveLength(8);
    expect(OLD_URL_REDIRECTS.every((rule) => rule.permanent && rule.source === "/")).toBe(true);
  });
});

describe("shop search and sort", () => {
  const products = [
    { name: "B", inspiredBy: "Sauvage", price: 800, salePrice: 500 },
    { name: "A", inspiredBy: "Other", price: 600, salePrice: null },
  ];

  it("searches name and inspiration and sorts by the price actually paid", () => {
    expect(searchAndSort(products, "sauv", "featured").map((p) => p.name)).toEqual(["B"]);
    expect(searchAndSort(products, "", "price-asc").map((p) => p.name)).toEqual(["B", "A"]);
    expect(searchAndSort(products, "", "name").map((p) => p.name)).toEqual(["A", "B"]);
  });
});
