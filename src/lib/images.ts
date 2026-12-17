/**
 * Product image variant rules shared by the developer-machine build script, the
 * image-serving route, the storefront components and tests.
 *
 * The image pipeline never upscales: every original is narrower than 1600 px, so the
 * largest variant is the original's real width. Standard 400 and 800 px variants are
 * produced only when they are strictly narrower than the original.
 *
 * R2 object keys: products/<slug>/<slug>-NN-<width>.webp
 * Public URLs:    /images/products/<slug>/<slug>-NN-<width>.webp
 */

export const STANDARD_IMAGE_WIDTHS = [400, 800] as const;
export const IMAGE_ROUTE_PREFIX = "/images/";

/** Sorted variant widths for an original image of the given pixel width. */
export function variantWidthsFor(originalWidth: number): number[] {
  if (!Number.isInteger(originalWidth) || originalWidth <= 0) {
    throw new RangeError(`Invalid image width: ${originalWidth}`);
  }
  const widths: number[] = STANDARD_IMAGE_WIDTHS.filter((width) => width < originalWidth);
  widths.push(originalWidth);
  return widths;
}

/** R2 key for one variant, e.g. products/baron/baron-01-800.webp. */
export function imageObjectKey(r2KeyBase: string, width: number): string {
  return `${r2KeyBase}-${width}.webp`;
}

/** Public URL served by the /images/[...key] route handler. */
export function imageUrl(r2KeyBase: string, width: number): string {
  return `${IMAGE_ROUTE_PREFIX}${imageObjectKey(r2KeyBase, width)}`;
}

/** Width used for the plain `src` fallback while browsers pick from `srcSet`. */
export function fallbackImageWidth(originalWidth: number): number {
  return originalWidth >= 800 ? 800 : originalWidth;
}

/** `srcSet` value listing every generated variant with its real pixel width. */
export function imageSrcSet(r2KeyBase: string, originalWidth: number): string {
  return variantWidthsFor(originalWidth)
    .map((width) => `${imageUrl(r2KeyBase, width)} ${width}w`)
    .join(", ");
}

const IMAGE_OBJECT_KEY = /^products\/[a-z0-9-]+\/[a-z0-9-]+-\d{2}-\d+\.webp$/;

/** True only for keys shaped like a generated product image variant (no traversal). */
export function isImageObjectKey(key: string): boolean {
  return IMAGE_OBJECT_KEY.test(key) && !key.includes("..");
}
