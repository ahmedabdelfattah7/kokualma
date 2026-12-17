import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDiffReport,
  buildSeedSql,
  compareExportWithPlan,
  normalizeCatalogue,
  type RawCatalogueExport,
} from "../../src/lib/catalogue.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const exportPath = path.join(root, "data", "catalogue-export.json");
const diffPath = path.join(root, "data", "catalogue-diff.md");
const generatedDir = path.join(root, "data", "generated");
const seedPath = path.join(generatedDir, "seed.sql");

const data = JSON.parse(readFileSync(exportPath, "utf8")) as RawCatalogueExport;

// Verify every original image against the SHA-256 recorded in the export.
let verifiedImages = 0;
for (const product of data.products) {
  for (const image of product.images) {
    const filePath = path.join(root, "data", image.file);
    if (!existsSync(filePath)) {
      throw new Error(`Missing original image: data/${image.file}`);
    }
    const bytes = readFileSync(filePath);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== image.sha256 || bytes.length !== image.size_bytes) {
      throw new Error(`Original image does not match export metadata: data/${image.file}`);
    }
    verifiedImages += 1;
  }
}

const catalogue = normalizeCatalogue(data);
const rows = compareExportWithPlan(data);
const mismatches = rows.filter((row) => row.issues.length > 0);

mkdirSync(generatedDir, { recursive: true });
writeFileSync(diffPath, buildDiffReport(data, catalogue), "utf8");
writeFileSync(seedPath, buildSeedSql(catalogue), "utf8");

if (mismatches.length > 0) {
  throw new Error(
    `Export differs from plan §5 (${mismatches.length} issue(s)); see data/catalogue-diff.md`,
  );
}

const categoryCounts = Object.fromEntries(
  catalogue.categories.map((category) => [
    category.slug,
    catalogue.products.filter((p) => p.categorySlug === category.slug).length,
  ]),
);
const soldOut = catalogue.products.filter((p) => p.stock === 0).map((p) => p.slug);

console.log(
  JSON.stringify(
    {
      products: catalogue.products.length,
      categoryCounts,
      images: verifiedImages,
      productImages: catalogue.products.reduce((sum, p) => sum + p.images.length, 0),
      shippingZones: catalogue.shippingZones.length,
      soldOut,
      mismatches: 0,
      outputs: ["data/catalogue-diff.md", "data/generated/seed.sql"],
    },
    null,
    2,
  ),
);
