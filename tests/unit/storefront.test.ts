import { describe, expect, it } from "vitest";
import {
  effectivePrice,
  isSoldOut,
  metaDescription,
  parseSeasonJson,
  sortProductImages,
} from "@/lib/storefront";

describe("storefront helpers", () => {
  it("parses valid season JSON and hides malformed data", () => {
    expect(parseSeasonJson('{"spring":60,"summer":40,"autumn":90,"winter":85}')).toEqual({
      spring: 60,
      summer: 40,
      autumn: 90,
      winter: 85,
    });
    expect(parseSeasonJson(null)).toBeNull();
    expect(parseSeasonJson("not json")).toBeNull();
    expect(parseSeasonJson('{"spring":60}')).toBeNull();
    expect(parseSeasonJson('{"spring":101,"summer":40,"autumn":90,"winter":85}')).toBeNull();
    expect(parseSeasonJson('{"spring":"60","summer":40,"autumn":90,"winter":85}')).toBeNull();
  });

  it("computes effective price and sold-out state", () => {
    expect(effectivePrice({ price: 75000, salePrice: 55000 })).toBe(55000);
    expect(effectivePrice({ price: 75000, salePrice: null })).toBe(75000);
    expect(isSoldOut({ stock: 0 })).toBe(true);
    expect(isSoldOut({ stock: 1 })).toBe(false);
  });

  it("orders images primary first, then sort order, without mutating input", () => {
    const images = [
      { id: "b", isPrimary: false, sortOrder: 1 },
      { id: "c", isPrimary: false, sortOrder: 0 },
      { id: "a", isPrimary: true, sortOrder: 9 },
    ];
    expect(sortProductImages(images).map((image) => image.id)).toEqual(["a", "c", "b"]);
    expect(images.map((image) => image.id)).toEqual(["b", "c", "a"]);
  });

  it("shortens meta descriptions without cutting mid-word", () => {
    expect(metaDescription("  Short   text  ")).toBe("Short text");
    const long =
      "A complex classical composition featuring crisp aromatics layered over spiced honey and rich oakmoss, timeless and distinctively structured.";
    const short = metaDescription(long, 80);
    expect(short.length).toBeLessThanOrEqual(80);
    expect(short.endsWith("…")).toBe(true);
    expect(long).toContain(short.slice(0, -1));
    expect(short.slice(0, -1).endsWith(" ")).toBe(false);
  });
});
