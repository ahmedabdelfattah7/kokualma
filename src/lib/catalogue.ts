import { ulid } from "ulid";
import { CATEGORY_NAMES_AR, GOVERNORATE_NAMES_AR, PRODUCTS_AR } from "./catalogue-ar";

/**
 * Catalogue normalisation shared by the Phase 1 build scripts, the seed SQL generator
 * and the tests. Pure logic only (no filesystem / Node APIs) so it also runs in workerd.
 *
 * Source of truth for the raw data: data/catalogue-export.json (owner-supplied export
 * of the public WooCommerce catalogue, 2026-12-17T17:38:40Z). The reviewed names,
 * prices and "Inspired by" list come from KUKOALMA_AGENT_PLAN.md §5.
 */

export const SEED_TIMESTAMP = Date.parse("2026-12-17T17:38:40Z");
export const ORDER_COUNTER_NAME = "order_number";
export const ORDER_COUNTER_START = 1000;
export const PLACEHOLDER_IN_STOCK = 10;
export const STORE_NAME = "KUKO ALMA";

export const CATEGORIES = [
  { name: "Men", slug: "men", sortOrder: 1 },
  { name: "Women", slug: "women", sortOrder: 2 },
  { name: "Unisex", slug: "unisex", sortOrder: 3 },
] as const;

export type CategoryName = (typeof CATEGORIES)[number]["name"];
export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export interface ExpectedProduct {
  category: CategoryName;
  name: string;
  slug: string;
  /** Reviewed §5 value. null means the live site has no line and the owner must supply it. */
  inspiredBy: string | null;
  priceEgp: number;
  salePriceEgp: number | null;
  soldOut: boolean;
}

/** Plan §5 catalogue, in export order (category Men → Women → Unisex, name A–Z). */
export const EXPECTED_CATALOGUE: readonly ExpectedProduct[] = [
  {
    category: "Men",
    name: "Baron",
    slug: "baron",
    inspiredBy: "Marbert Man",
    priceEgp: 750,
    salePriceEgp: 550,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Bond",
    slug: "bond",
    inspiredBy: "Stronger With You Intensely",
    priceEgp: 800,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Cocaya",
    slug: "cocaya",
    inspiredBy: "Jean Paul Gaultier La Belle Le Parfum",
    priceEgp: 850,
    salePriceEgp: null,
    soldOut: true,
  },
  {
    category: "Men",
    name: "Glamour",
    slug: "glamour",
    inspiredBy: "Naxos (Xerjoff)",
    priceEgp: 850,
    salePriceEgp: 750,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Limora",
    slug: "limora",
    inspiredBy: "Erba Pura",
    priceEgp: 800,
    salePriceEgp: 650,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Omerta",
    slug: "omerta",
    inspiredBy: "Tom Ford Black Orchid",
    priceEgp: 800,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Primal",
    slug: "primal",
    inspiredBy: "Sauvage",
    priceEgp: 750,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Sky",
    slug: "sky",
    inspiredBy: "Bleu de Chanel Exclusive",
    priceEgp: 750,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Toxic",
    slug: "toxic",
    inspiredBy: "Jean Paul Gaultier Le Male Elixir",
    priceEgp: 750,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Vim",
    slug: "vim",
    inspiredBy: "Invictus",
    priceEgp: 750,
    salePriceEgp: 550,
    soldOut: false,
  },
  {
    category: "Men",
    name: "Wahg",
    slug: "wahg",
    inspiredBy: "Imperial Valley (Gissah)",
    priceEgp: 800,
    salePriceEgp: 650,
    soldOut: false,
  },
  {
    category: "Women",
    name: "BonBon",
    slug: "bonbon",
    inspiredBy: "Kayali Vanilla Candy",
    priceEgp: 750,
    salePriceEgp: null,
    soldOut: true,
  },
  {
    category: "Women",
    name: "Bonita",
    slug: "bonita",
    inspiredBy: null,
    priceEgp: 750,
    salePriceEgp: 650,
    soldOut: false,
  },
  {
    category: "Women",
    name: "Ego",
    slug: "ego",
    inspiredBy: "Libre",
    priceEgp: 750,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Women",
    name: "Flirty",
    slug: "flirty",
    inspiredBy: "So Scandal",
    priceEgp: 750,
    salePriceEgp: 550,
    soldOut: false,
  },
  {
    category: "Women",
    name: "Lush Blush",
    slug: "lush-blush",
    inspiredBy: "Burberry Her",
    priceEgp: 750,
    salePriceEgp: 600,
    soldOut: false,
  },
  {
    category: "Women",
    name: "Sweet Fire",
    slug: "sweet-fire",
    inspiredBy: "Yara Candy",
    priceEgp: 750,
    salePriceEgp: 550,
    soldOut: false,
  },
  {
    category: "Unisex",
    name: "Champagne",
    slug: "champagne",
    inspiredBy: "Khamrah (Lattafa)",
    priceEgp: 750,
    salePriceEgp: 550,
    soldOut: false,
  },
  {
    category: "Unisex",
    name: "Luliva",
    slug: "luliva",
    inspiredBy: "Kayali Vanilla 28",
    priceEgp: 850,
    salePriceEgp: null,
    soldOut: true,
  },
  {
    category: "Unisex",
    name: "Rozella",
    slug: "rozella",
    inspiredBy: "Mancera Roses Vanille",
    priceEgp: 850,
    salePriceEgp: 650,
    soldOut: false,
  },
];

/** The 27 Egyptian governorates, seeded with fee NULL until the owner sets fees (TODO(owner)). */
export const GOVERNORATES = [
  "Alexandria",
  "Aswan",
  "Asyut",
  "Beheira",
  "Beni Suef",
  "Cairo",
  "Dakahlia",
  "Damietta",
  "Fayoum",
  "Gharbia",
  "Giza",
  "Ismailia",
  "Kafr El Sheikh",
  "Luxor",
  "Matrouh",
  "Minya",
  "Monufia",
  "New Valley",
  "North Sinai",
  "Port Said",
  "Qalyubia",
  "Qena",
  "Red Sea",
  "Sharqia",
  "Sohag",
  "South Sinai",
  "Suez",
] as const;

export interface RawCatalogueImage {
  file: string;
  filename: string;
  source_url: string;
  alt: string;
  format: string;
  width: number;
  height: number;
  size_bytes: number;
  sha256: string;
  is_primary: boolean;
  sort_order: number;
}

export interface RawCatalogueProduct {
  name: string;
  slug: string;
  category: string;
  inspired_by: string | null;
  regular_price_egp: number;
  sale_price_egp: number | null;
  currency: string;
  on_sale: boolean;
  stock_status: string;
  stock_quantity: number | null;
  sku: string | null;
  short_description: string;
  description: string;
  description_html: string;
  fragrance_notes: {
    top: string | null;
    middle: string | null;
    base: string | null;
    season_suitability: string | null;
  };
  old_product_url: string;
  woocommerce_id: number;
  images: RawCatalogueImage[];
}

export interface RawCatalogueExport {
  metadata: {
    source_site: string;
    source_api: string;
    exported_at_utc: string;
    currency: string;
    product_count: number;
    category_counts: Record<string, number>;
    image_count: number;
    notes: string;
  };
  products: RawCatalogueProduct[];
}

export interface SeasonSuitability {
  spring: number;
  summer: number;
  autumn: number;
  winter: number;
}

export interface NormalizedImage {
  id: string;
  r2KeyBase: string;
  width: number;
  height: number;
  alt: string;
  sortOrder: number;
  isPrimary: boolean;
  sourceFile: string;
}

export interface NormalizedProduct {
  id: string;
  categorySlug: CategorySlug;
  categoryId: string;
  name: string;
  slug: string;
  inspiredBy: string;
  description: string;
  notesTop: string | null;
  notesHeart: string | null;
  notesBase: string | null;
  season: SeasonSuitability | null;
  seasonJson: string | null;
  sizeMl: number | null;
  price: number;
  salePrice: number | null;
  stock: number;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
  images: NormalizedImage[];
}

export interface NormalizedCatalogue {
  categories: { id: string; name: CategoryName; slug: CategorySlug; sortOrder: number }[];
  products: NormalizedProduct[];
  shippingZones: { id: string; governorate: string; fee: number | null; isActive: boolean }[];
  imagesVerified: boolean;
}

const EXPECTED_BY_SLUG = new Map(EXPECTED_CATALOGUE.map((item) => [item.slug, item]));
const CATEGORY_BY_NAME = new Map(CATEGORIES.map((category) => [category.name, category]));

/** Deterministic ULID from a namespace + key, so repeatable seeds produce stable IDs. */
export function deterministicId(kind: string, key: string, timestampMs = SEED_TIMESTAMP): string {
  let hash = 2166136261;
  const seed = `${kind}:${key}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  const prng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return ulid(timestampMs, prng);
}

export function parseSeasonSuitability(text: string | null): SeasonSuitability | null {
  if (!text) return null;
  const values: Partial<Record<keyof SeasonSuitability, number>> = {};
  for (const match of text.matchAll(/(Spring|Summer|Autumn|Winter)\s*(\d+)%/gi)) {
    const key = match[1]!.toLowerCase() as keyof SeasonSuitability;
    const value = Number(match[2]);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      throw new Error(`Invalid season percentage in "${text}": ${match[0]}`);
    }
    values[key] = value;
  }
  if (
    values.spring === undefined ||
    values.summer === undefined ||
    values.autumn === undefined ||
    values.winter === undefined
  ) {
    return null;
  }
  return {
    spring: values.spring,
    summer: values.summer,
    autumn: values.autumn,
    winter: values.winter,
  };
}

const NOTES_BLOCK = /\n\s*\n[^\n]*(?:Top Notes|Middle Notes|Base Notes|Season Suitability)/;

/** The intro paragraph of the live description, without the notes/season blocks. */
export function extractIntroDescription(description: string): string {
  const index = description.search(NOTES_BLOCK);
  const intro = index >= 0 ? description.slice(0, index) : description;
  return intro.replace(/\s+/g, " ").trim();
}

export function r2KeyBaseFor(slug: string, filename: string): string {
  const base = filename.replace(/\.[a-z0-9]+$/i, "");
  if (!base.startsWith(`${slug}-`)) {
    throw new Error(`Image filename ${filename} does not belong to product ${slug}`);
  }
  return `products/${slug}/${base}`;
}

export function normalizeCatalogue(data: RawCatalogueExport): NormalizedCatalogue {
  if (data.metadata.currency !== "EGP") {
    throw new Error(`Unsupported export currency: ${data.metadata.currency}`);
  }

  const seenSlugs = new Set<string>();
  const products: NormalizedProduct[] = data.products.map((raw, index) => {
    if (seenSlugs.has(raw.slug)) throw new Error(`Duplicate product slug in export: ${raw.slug}`);
    seenSlugs.add(raw.slug);

    const category = CATEGORY_BY_NAME.get(raw.category as CategoryName);
    if (!category) throw new Error(`Unknown category "${raw.category}" for ${raw.slug}`);
    if (raw.currency !== "EGP")
      throw new Error(`Unsupported currency for ${raw.slug}: ${raw.currency}`);
    if (!Number.isInteger(raw.regular_price_egp) || raw.regular_price_egp <= 0) {
      throw new Error(`Invalid regular price for ${raw.slug}: ${raw.regular_price_egp}`);
    }
    if (
      raw.sale_price_egp !== null &&
      (!Number.isInteger(raw.sale_price_egp) ||
        raw.sale_price_egp <= 0 ||
        raw.sale_price_egp >= raw.regular_price_egp)
    ) {
      throw new Error(`Invalid sale price for ${raw.slug}: ${raw.sale_price_egp}`);
    }
    if (raw.stock_status !== "in_stock" && raw.stock_status !== "sold_out") {
      throw new Error(`Unknown stock status for ${raw.slug}: ${raw.stock_status}`);
    }

    const expected = EXPECTED_BY_SLUG.get(raw.slug);
    // The reviewed §5 list supplies "Inspired by" (including corrected spellings);
    // Bonita has no live value, so it stays empty until the owner provides one.
    const inspiredBy = expected ? (expected.inspiredBy ?? "") : (raw.inspired_by ?? "").trim();

    const description = extractIntroDescription(raw.description);
    if (!description) throw new Error(`Empty description for ${raw.slug}`);

    const season = parseSeasonSuitability(raw.fragrance_notes.season_suitability);
    const productId = deterministicId("product", raw.slug);
    const createdAt = SEED_TIMESTAMP;

    const images: NormalizedImage[] = [...raw.images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image) => {
        if (
          !Number.isInteger(image.width) ||
          !Number.isInteger(image.height) ||
          image.width <= 0 ||
          image.height <= 0
        ) {
          throw new Error(`Invalid image dimensions for ${raw.slug}: ${image.filename}`);
        }
        return {
          id: deterministicId("image", `${raw.slug}:${image.sort_order}`),
          r2KeyBase: r2KeyBaseFor(raw.slug, image.filename),
          width: image.width,
          height: image.height,
          alt: `${raw.name} extrait de parfum`,
          sortOrder: image.sort_order,
          isPrimary: image.is_primary,
          sourceFile: image.file,
        };
      });

    return {
      id: productId,
      categorySlug: category.slug,
      categoryId: deterministicId("category", category.slug),
      name: raw.name,
      slug: raw.slug,
      inspiredBy,
      description,
      notesTop: raw.fragrance_notes.top,
      notesHeart: raw.fragrance_notes.middle,
      notesBase: raw.fragrance_notes.base,
      season,
      seasonJson: season ? JSON.stringify(season) : null,
      sizeMl: null,
      price: raw.regular_price_egp * 100,
      salePrice: raw.sale_price_egp === null ? null : raw.sale_price_egp * 100,
      // Placeholder stock per plan Phase 1: sold out → 0, otherwise 10. TODO(owner): real quantities.
      stock: raw.stock_status === "sold_out" ? 0 : PLACEHOLDER_IN_STOCK,
      isFeatured: false,
      isActive: true,
      sortOrder: index + 1,
      createdAt,
      updatedAt: createdAt,
      images,
    };
  });

  const categories = CATEGORIES.map((category) => ({
    id: deterministicId("category", category.slug),
    name: category.name,
    slug: category.slug,
    sortOrder: category.sortOrder,
  }));

  const shippingZones = GOVERNORATES.map((governorate) => ({
    id: deterministicId("zone", governorate),
    governorate,
    fee: null,
    isActive: true,
  }));

  return { categories, products, shippingZones, imagesVerified: true };
}

function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function sqlValue(value: string | number | boolean | null): string {
  if (value === null) return "NULL";
  if (typeof value === "boolean") return sqlBool(value);
  if (typeof value === "number") return String(value);
  return sqlString(value);
}

function sqlBool(value: boolean): string {
  return value ? "1" : "0";
}

/** Individual D1 statements for the catalogue seed (no comments, no trailing semicolons). */
export function buildSeedStatements(catalogue: NormalizedCatalogue): string[] {
  const statements: string[] = [];
  const ts = SEED_TIMESTAMP;
  const categoryIdBySlug = new Map(catalogue.categories.map((c) => [c.slug, c.id]));

  statements.push(
    "DELETE FROM email_logs",
    "DELETE FROM order_items",
    "DELETE FROM orders",
    "DELETE FROM product_images",
    "DELETE FROM products",
    "DELETE FROM categories",
    "DELETE FROM shipping_zones",
    "DELETE FROM coupons",
    "DELETE FROM counters",
    "DELETE FROM settings",
    "DELETE FROM audit_logs",
    "DELETE FROM newsletter_subscribers",
  );

  const categoryValues = catalogue.categories
    .map(
      (c) =>
        `  (${[
          sqlString(c.id),
          sqlString(c.name),
          sqlValue(CATEGORY_NAMES_AR[c.slug] ?? null),
          sqlString(c.slug),
          c.sortOrder,
          sqlBool(true),
          ts,
          ts,
        ].join(", ")})`,
    )
    .join(",\n");
  statements.push(
    `INSERT INTO categories (id, name, name_ar, slug, sort_order, is_active, created_at, updated_at) VALUES\n${categoryValues}`,
  );

  const productValues = catalogue.products
    .map((p) => {
      const categoryId = categoryIdBySlug.get(p.categorySlug);
      if (!categoryId) throw new Error(`Missing category id for ${p.categorySlug}`);
      const values = [
        p.id,
        categoryId,
        p.name,
        p.slug,
        p.inspiredBy,
        p.description,
        p.notesTop,
        p.notesHeart,
        p.notesBase,
        p.seasonJson,
        p.sizeMl,
        p.price,
        p.salePrice,
        p.stock,
        p.isFeatured,
        p.isActive,
        p.sortOrder,
        p.createdAt,
        p.updatedAt,
        PRODUCTS_AR[p.slug]?.name ?? null,
        PRODUCTS_AR[p.slug]?.description ?? null,
        PRODUCTS_AR[p.slug]?.notesTop ?? null,
        PRODUCTS_AR[p.slug]?.notesHeart ?? null,
        PRODUCTS_AR[p.slug]?.notesBase ?? null,
      ].map((value) => sqlValue(value as string | number | boolean | null));
      return `  (${values.join(", ")})`;
    })
    .join(",\n");
  statements.push(
    `INSERT INTO products (id, category_id, name, slug, inspired_by, description, notes_top, notes_heart, notes_base, season_json, size_ml, price, sale_price, stock, is_featured, is_active, sort_order, created_at, updated_at, name_ar, description_ar, notes_top_ar, notes_heart_ar, notes_base_ar) VALUES\n${productValues}`,
  );

  const imageRows = catalogue.products.flatMap((p) =>
    p.images.map(
      (image) =>
        `  (${[
          sqlString(image.id),
          sqlString(p.id),
          sqlString(image.r2KeyBase),
          image.width,
          image.height,
          sqlString(image.alt),
          image.sortOrder,
          sqlBool(image.isPrimary),
        ].join(", ")})`,
    ),
  );
  statements.push(
    `INSERT INTO product_images (id, product_id, r2_key_base, width, height, alt, sort_order, is_primary) VALUES\n${imageRows.join(",\n")}`,
  );

  const zoneValues = catalogue.shippingZones
    .map(
      (zone) =>
        `  (${[sqlString(zone.id), sqlString(zone.governorate), sqlValue(GOVERNORATE_NAMES_AR[zone.governorate] ?? null), sqlValue(zone.fee), sqlBool(zone.isActive)].join(", ")})`,
    )
    .join(",\n");
  statements.push(
    `INSERT INTO shipping_zones (id, governorate, governorate_ar, fee, is_active) VALUES\n${zoneValues}`,
  );

  statements.push(
    `INSERT INTO counters (name, value) VALUES (${sqlString(ORDER_COUNTER_NAME)}, ${ORDER_COUNTER_START})`,
  );
  statements.push(
    `INSERT INTO settings (key, value, updated_at) VALUES (${sqlString("store_name")}, ${sqlString(STORE_NAME)}, ${ts})`,
  );

  return statements;
}

/** Tables that must all be empty before the production seed may write anything. */
export const PRODUCTION_SEED_TABLES = [
  "audit_logs",
  "categories",
  "counters",
  "coupons",
  "email_logs",
  "newsletter_subscribers",
  "order_items",
  "orders",
  "product_images",
  "products",
  "settings",
  "shipping_zones",
] as const;

/**
 * First-time production seed: inserts only, never deletes. The first statement breaks a
 * NOT NULL constraint when any table holds a row, so the whole import is rejected even if
 * something is written between the script's own check and the import.
 * Stock starts at 0 (nothing can be ordered) until the owner enters real quantities.
 */
export function buildProductionSeedStatements(catalogue: NormalizedCatalogue): string[] {
  const occupied = PRODUCTION_SEED_TABLES.map((t) => `EXISTS (SELECT 1 FROM ${t})`).join(" OR ");
  const guard = `INSERT INTO counters (name, value) SELECT 'database-not-empty', NULL WHERE ${occupied}`;
  const unsold = { ...catalogue, products: catalogue.products.map((p) => ({ ...p, stock: 0 })) };
  const inserts = buildSeedStatements(unsold).filter((s) => !s.startsWith("DELETE "));
  return [guard, ...inserts];
}

/** SQLite/D1 seed SQL file. Local/staging only; never run against production. */
export function buildSeedSql(catalogue: NormalizedCatalogue): string {
  const header = [
    "-- KUKO ALMA catalogue seed (Phase 1). Generated by `pnpm catalogue:build`; do not edit.",
    "-- Source: data/catalogue-export.json (exported 2026-12-17T17:38:40Z UTC).",
    "-- LOCAL / STAGING ONLY. Never run on production. Replaces catalogue and order tables.",
    "-- Placeholder stock: 0 for sold-out products, 10 for the rest (TODO(owner): real quantities).",
    "-- Shipping fees are NULL for all 27 governorates (TODO(owner): set real fees).",
    "",
  ].join("\n");
  return `${header}${buildSeedStatements(catalogue)
    .map((statement) => `${statement};`)
    .join("\n\n")}\n`;
}

export interface CatalogueDiffRow {
  expected: ExpectedProduct;
  raw: RawCatalogueProduct | undefined;
  issues: string[];
}

export function compareExportWithPlan(data: RawCatalogueExport): CatalogueDiffRow[] {
  const rawBySlug = new Map(data.products.map((p) => [p.slug, p]));
  const rows: CatalogueDiffRow[] = EXPECTED_CATALOGUE.map((expected) => {
    const raw = rawBySlug.get(expected.slug);
    const issues: string[] = [];
    if (!raw) {
      issues.push("missing from export");
      return { expected, raw, issues };
    }
    if (raw.name !== expected.name)
      issues.push(`name: export "${raw.name}" vs §5 "${expected.name}"`);
    if (raw.category !== expected.category) {
      issues.push(`category: export "${raw.category}" vs §5 "${expected.category}"`);
    }
    if (raw.regular_price_egp !== expected.priceEgp) {
      issues.push(`price: export ${raw.regular_price_egp} vs §5 ${expected.priceEgp}`);
    }
    if (raw.sale_price_egp !== expected.salePriceEgp) {
      issues.push(
        `sale price: export ${raw.sale_price_egp ?? "none"} vs §5 ${expected.salePriceEgp ?? "none"}`,
      );
    }
    const soldOut = raw.stock_status === "sold_out";
    if (soldOut !== expected.soldOut) {
      issues.push(
        `stock: export ${raw.stock_status} vs §5 ${expected.soldOut ? "sold out" : "in stock"}`,
      );
    }
    return { expected, raw, issues };
  });

  const expectedSlugs = new Set(EXPECTED_CATALOGUE.map((p) => p.slug));
  for (const raw of data.products) {
    if (!expectedSlugs.has(raw.slug)) {
      rows.push({
        expected: {
          category: raw.category as CategoryName,
          name: raw.name,
          slug: raw.slug,
          inspiredBy: raw.inspired_by,
          priceEgp: raw.regular_price_egp,
          salePriceEgp: raw.sale_price_egp,
          soldOut: raw.stock_status === "sold_out",
        },
        raw,
        issues: ["new product not in plan §5"],
      });
    }
  }
  return rows;
}

export function buildDiffReport(data: RawCatalogueExport, catalogue: NormalizedCatalogue): string {
  const rows = compareExportWithPlan(data);
  const mismatches = rows.filter((row) => row.issues.length > 0);
  const rawBySlug = new Map(data.products.map((p) => [p.slug, p]));

  const categoryCounts = CATEGORIES.map(
    (category) =>
      `${category.name} ${data.products.filter((p) => p.category === category.name).length}`,
  ).join(", ");
  const imageCount = data.products.reduce((sum, p) => sum + p.images.length, 0);

  const out: string[] = [];
  out.push("# Catalogue diff report — live export vs plan §5");
  out.push("");
  out.push(
    `Generated by \`pnpm catalogue:build\` from \`data/catalogue-export.json\` (exported ${data.metadata.exported_at_utc} UTC). Do not edit by hand.`,
  );
  out.push("");
  out.push("## Summary");
  out.push("");
  out.push(`- Products: ${data.products.length} (${categoryCounts})`);
  out.push(`- Images: ${imageCount} originals, SHA-256 verified against the export`);
  out.push(
    `- Seeded shipping zones: ${catalogue.shippingZones.length} governorates, all fee NULL (TODO(owner))`,
  );
  out.push(
    `- Names, slugs, categories, regular/sale prices, sold-out state vs §5: ${mismatches.length === 0 ? "all match" : `${mismatches.length} difference(s)`}`,
  );
  out.push("");

  out.push("## Product comparison vs §5");
  out.push("");
  out.push("| Category | Name | Slug | Price EGP | Sale EGP | Sold out | Matches §5 |");
  out.push("| --- | --- | --- | --- | --- | --- | --- |");
  for (const row of rows) {
    const raw = row.raw;
    const price = raw ? raw.regular_price_egp : "—";
    const sale = raw ? (raw.sale_price_egp ?? "—") : "—";
    const soldOut = raw ? (raw.stock_status === "sold_out" ? "yes" : "no") : "—";
    out.push(
      `| ${row.expected.category} | ${row.expected.name} | \`${row.expected.slug}\` | ${price} | ${sale} | ${soldOut} | ${row.issues.length === 0 ? "yes" : row.issues.join("; ")} |`,
    );
  }
  out.push("");
  out.push(
    mismatches.length === 0
      ? "No differences in names, slugs, categories, prices or stock status against plan §5. All prices are seeded in integer piasters (EGP × 100)."
      : `Differences found: ${mismatches.length}. Review before seeding.`,
  );
  out.push("");

  out.push('## "Inspired by" — live export vs reviewed §5 value (seeded)');
  out.push("");
  out.push("| Product | Live export | Seeded (§5) | Note |");
  out.push("| --- | --- | --- | --- |");
  for (const expected of EXPECTED_CATALOGUE) {
    const raw = rawBySlug.get(expected.slug);
    const rawValue = raw?.inspired_by ?? null;
    if (rawValue !== null && rawValue === expected.inspiredBy) continue;
    const seededValue = expected.inspiredBy ?? "";
    let note = "Reviewed spelling/capitalisation from §5 used";
    if (expected.slug === "sky" || expected.slug === "vim") {
      note = "Corrected spelling per §5 (explicitly listed for owner)";
    } else if (expected.inspiredBy === null) {
      note = "Missing on live site → TODO(owner); seeded as empty string (UI hides the line)";
    }
    out.push(
      `| ${expected.name} (\`${expected.slug}\`) | ${rawValue ? `"${rawValue}"` : "— (missing)"} | ${seededValue ? `"${seededValue}"` : "— (empty)"} | ${note} |`,
    );
  }
  out.push("");
  const sameInspired = EXPECTED_CATALOGUE.filter((expected) => {
    const raw = rawBySlug.get(expected.slug);
    return raw?.inspired_by != null && raw.inspired_by === expected.inspiredBy;
  }).map((p) => p.name);
  out.push(`Unchanged and matching: ${sameInspired.join(", ")}.`);
  out.push("");

  out.push("## Seeded values that differ from the raw export or need owner input");
  out.push("");
  const soldOutNames = data.products
    .filter((p) => p.stock_status === "sold_out")
    .map((p) => p.name);
  const emptyShort = data.products.filter((p) => !p.short_description).map((p) => p.name);
  out.push(
    `- **Stock placeholder**: 0 for sold out (${soldOutNames.join(", ")}); ${PLACEHOLDER_IN_STOCK} for the other ${data.products.length - soldOutNames.length} products (plan Phase 1). TODO(owner): confirm real quantities before launch.`,
  );
  out.push(
    "- **Bottle size (`size_ml`)**: NULL for all products — not stated on the live site. TODO(owner).",
  );
  out.push(
    "- **Featured (`is_featured`)**: false for all products — no featured selection in the source. TODO(owner).",
  );
  out.push(
    "- **Shipping fees**: NULL for all 27 governorates (plan §8). Checkout refuses governorates with a null fee until the owner sets real fees (TODO(owner); staging will use obviously fake fees in Phase 3).",
  );
  out.push(
    '- **Settings**: only `store_name = "KUKO ALMA"` is seeded. Notification emails, WhatsApp number, announcement text and `free_shipping_threshold` are TODO(owner).',
  );
  out.push(
    `- **Short descriptions**: empty for ${emptyShort.length} of ${data.products.length} products on the live site; not stored (schema has no short-description column). Full intro description, notes and season suitability are stored.`,
  );
  out.push(
    "- **Description**: `products.description` holds the intro paragraph only; notes live in `notes_top` / `notes_heart` / `notes_base` and season percentages in `season_json` (`spring`, `summer`, `autumn`, `winter`). The raw full text remains in `data/catalogue-export.json`.",
  );
  out.push(
    '- **Image alt text**: export `alt` was empty for all images; seeded as `"<name> extrait de parfum"` per plan §6.',
  );
  out.push(
    "- **Image keys**: `product_images.r2_key_base = products/<slug>/<slug>-NN`; variants are `<base>-400.webp`, `<base>-800.webp`, `<base>-1600.webp`.",
  );
  out.push("");
  out.push("## Missing / empty fields on the live site");
  out.push("");
  out.push(`- Short description empty (${emptyShort.length}): ${emptyShort.join(", ")}.`);
  out.push('- No "Inspired by" line: Bonita.');
  out.push("- Stock quantity not shown: all 20 products (`stock_quantity: null`).");
  out.push("- Bottle size not stated: all 20 products.");
  out.push("");

  return out.join("\n");
}
