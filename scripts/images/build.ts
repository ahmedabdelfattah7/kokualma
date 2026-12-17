import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { normalizeCatalogue, type RawCatalogueExport } from "../../src/lib/catalogue.ts";
import { variantWidthsFor } from "../../src/lib/images.ts";

/**
 * Phase 1/2 image pipeline (developer machine only; sharp does not run in Workers).
 * Converts each original image in data/images into WebP variants without upscaling:
 * 400 and 800 px wide where the original is wider, plus the original's real width as
 * the largest variant. Quality 80, written to:
 *   data/generated/products/<slug>/<slug>-NN-<width>.webp
 * and a manifest at data/generated/images-manifest.json for upload/verification.
 * R2 keys are `products/<slug>/<slug>-NN-<width>.webp`.
 */

const WEBP_QUALITY = 80;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const data = JSON.parse(
  readFileSync(path.join(root, "data", "catalogue-export.json"), "utf8"),
) as RawCatalogueExport;
const catalogue = normalizeCatalogue(data);

const generatedDir = path.join(root, "data", "generated");
const productsDir = path.join(generatedDir, "products");
rmSync(productsDir, { recursive: true, force: true });
mkdirSync(productsDir, { recursive: true });

interface ManifestVariant {
  key: string;
  file: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
}

interface ManifestImage {
  productSlug: string;
  r2KeyBase: string;
  sortOrder: number;
  isPrimary: boolean;
  alt: string;
  original: {
    file: string;
    format: string;
    width: number;
    height: number;
    sha256: string;
  };
  variants: ManifestVariant[];
}

const manifest: ManifestImage[] = [];
let totalBytes = 0;
let totalVariants = 0;

for (const product of catalogue.products) {
  const rawProduct = data.products.find((p) => p.slug === product.slug);
  if (!rawProduct) throw new Error(`Missing raw product for ${product.slug}`);

  for (const image of product.images) {
    const rawImage = rawProduct.images.find((img) => img.sort_order === image.sortOrder);
    if (!rawImage) throw new Error(`Missing raw image for ${product.slug} #${image.sortOrder}`);

    const originalPath = path.join(root, "data", rawImage.file);
    if (!existsSync(originalPath)) throw new Error(`Missing original image: data/${rawImage.file}`);
    const originalBytes = readFileSync(originalPath);
    const originalSha = createHash("sha256").update(originalBytes).digest("hex");
    if (originalSha !== rawImage.sha256) {
      throw new Error(`Original image SHA-256 mismatch: data/${rawImage.file}`);
    }

    const widths = variantWidthsFor(rawImage.width);
    const variants: ManifestVariant[] = [];
    for (const width of widths) {
      const { data: buffer, info } = await sharp(originalBytes)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer({ resolveWithObject: true });

      if (info.format !== "webp" || info.width !== width) {
        throw new Error(
          `Unexpected output for ${rawImage.filename}@${width}: ${info.format} ${info.width}x${info.height}`,
        );
      }

      const key = `${image.r2KeyBase}-${width}.webp`;
      const relativeFile = path.posix.join("data", "generated", key);
      const outputPath = path.join(root, relativeFile);
      mkdirSync(path.dirname(outputPath), { recursive: true });
      writeFileSync(outputPath, buffer);

      totalBytes += buffer.length;
      totalVariants += 1;
      variants.push({
        key,
        file: relativeFile,
        width: info.width,
        height: info.height,
        bytes: buffer.length,
        sha256: createHash("sha256").update(buffer).digest("hex"),
      });
    }

    manifest.push({
      productSlug: product.slug,
      r2KeyBase: image.r2KeyBase,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
      alt: image.alt,
      original: {
        file: rawImage.file,
        format: rawImage.format,
        width: rawImage.width,
        height: rawImage.height,
        sha256: rawImage.sha256,
      },
      variants,
    });
  }
}

const manifestPath = path.join(generatedDir, "images-manifest.json");
writeFileSync(
  manifestPath,
  `${JSON.stringify(
    {
      pipeline: {
        source: "data/catalogue-export.json",
        standardWidths: [400, 800],
        largestWidth: "original width (never upscaled)",
        format: "webp",
        quality: WEBP_QUALITY,
        r2KeyPattern: "products/<slug>/<slug>-NN-<width>.webp",
      },
      images: manifest,
    },
    null,
    2,
  )}\n`,
  "utf8",
);

console.log(
  JSON.stringify(
    {
      images: manifest.length,
      variants: totalVariants,
      totalBytes,
      manifest: "data/generated/images-manifest.json",
      outputDir: "data/generated/products",
    },
    null,
    2,
  ),
);
