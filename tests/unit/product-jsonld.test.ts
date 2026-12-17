import { describe, expect, it } from "vitest";
import { buildProductJsonLd } from "@/lib/product-jsonld";

const base = {
  name: "Baron",
  slug: "baron",
  description: "A complex classical composition.",
  categoryName: "Men",
  price: 75000,
  salePrice: 55000 as number | null,
  stock: 10,
  images: [
    {
      url: "https://kukoalma.com/images/products/baron/baron-01-1240.webp",
      width: 1240,
      height: 1508,
    },
  ],
  siteUrl: "https://kukoalma.com",
};

describe("product JSON-LD", () => {
  it("emits Product + Offer with the effective sale price", () => {
    const data = JSON.parse(buildProductJsonLd(base));
    expect(data["@context"]).toBe("https://schema.org");
    expect(data["@type"]).toBe("Product");
    expect(data.name).toBe("Baron");
    expect(data.url).toBe("https://kukoalma.com/product/baron");
    expect(data.offers.priceCurrency).toBe("EGP");
    expect(data.offers.price).toBe("550.00");
    expect(data.offers.availability).toBe("https://schema.org/InStock");
    expect(data.image).toEqual([base.images[0]!.url]);
  });

  it("uses the regular price when not on sale and marks sold out", () => {
    const data = JSON.parse(
      buildProductJsonLd({ ...base, salePrice: null, stock: 0, description: "Cocaya" }),
    );
    expect(data.offers.price).toBe("750.00");
    expect(data.offers.availability).toBe("https://schema.org/SoldOut");
  });

  it("escapes '<' so text cannot close the script tag", () => {
    const json = buildProductJsonLd({ ...base, description: "</script><script>alert(1)</script>" });
    expect(json).not.toContain("</script>");
    expect(json).toContain("\\u003c/script>");
  });
});
