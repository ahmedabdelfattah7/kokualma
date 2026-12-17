import { describe, expect, it } from "vitest";
import {
  fallbackImageWidth,
  imageObjectKey,
  imageSrcSet,
  imageUrl,
  isImageObjectKey,
  variantWidthsFor,
} from "@/lib/images";

describe("image variants (no upscaling)", () => {
  it("uses the original's real width as the largest variant", () => {
    expect(variantWidthsFor(1240)).toEqual([400, 800, 1240]);
    expect(variantWidthsFor(754)).toEqual([400, 754]);
    expect(variantWidthsFor(800)).toEqual([400, 800]);
    expect(variantWidthsFor(400)).toEqual([400]);
    expect(variantWidthsFor(380)).toEqual([380]);
  });

  it("rejects invalid widths", () => {
    expect(() => variantWidthsFor(0)).toThrow(RangeError);
    expect(() => variantWidthsFor(-5)).toThrow(RangeError);
    expect(() => variantWidthsFor(800.5)).toThrow(RangeError);
  });

  it("builds object keys, URLs and srcsets with real pixel widths", () => {
    expect(imageObjectKey("products/baron/baron-01", 826)).toBe("products/baron/baron-01-826.webp");
    expect(imageUrl("products/baron/baron-01", 826)).toBe(
      "/images/products/baron/baron-01-826.webp",
    );
    expect(imageSrcSet("products/omerta/omerta-01", 796)).toBe(
      "/images/products/omerta/omerta-01-400.webp 400w, /images/products/omerta/omerta-01-796.webp 796w",
    );
    expect(fallbackImageWidth(1240)).toBe(800);
    expect(fallbackImageWidth(796)).toBe(796);
    expect(fallbackImageWidth(400)).toBe(400);
  });

  it("accepts only generated product image keys", () => {
    expect(isImageObjectKey("products/baron/baron-01-800.webp")).toBe(true);
    expect(isImageObjectKey("products/lush-blush/lush-blush-02-1240.webp")).toBe(true);
    expect(isImageObjectKey("products/baron/../secret.webp")).toBe(false);
    expect(isImageObjectKey("products/baron/baron-01-1600.jpg")).toBe(false);
    expect(isImageObjectKey("/products/baron/baron-01-800.webp")).toBe(false);
    expect(isImageObjectKey("other/baron/baron-01-800.webp")).toBe(false);
  });
});
