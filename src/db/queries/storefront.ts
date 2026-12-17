import { and, asc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/db";
import { categories, productImages, products } from "@/db/schema";
import { parseSeasonJson, sortProductImages, type SeasonSuitability } from "@/lib/storefront";

export interface StoreProductImage {
  id: string;
  r2KeyBase: string;
  width: number;
  height: number;
  alt: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  inspiredBy: string;
  description: string;
  notesTop: string | null;
  notesHeart: string | null;
  notesBase: string | null;
  season: SeasonSuitability | null;
  sizeMl: number | null;
  price: number;
  salePrice: number | null;
  stock: number;
  isFeatured: boolean;
  sortOrder: number;
  category: { id: string; name: string; slug: string };
  images: StoreProductImage[];
}

/** Loads the active catalogue (products, categories and images) in two D1 queries. */
export async function loadCatalogueFromDb(db: Database): Promise<StoreProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      inspiredBy: products.inspiredBy,
      description: products.description,
      notesTop: products.notesTop,
      notesHeart: products.notesHeart,
      notesBase: products.notesBase,
      seasonJson: products.seasonJson,
      sizeMl: products.sizeMl,
      price: products.price,
      salePrice: products.salePrice,
      stock: products.stock,
      isFeatured: products.isFeatured,
      sortOrder: products.sortOrder,
      categoryId: categories.id,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isActive, true), eq(categories.isActive, true)))
    .orderBy(asc(products.sortOrder), asc(products.name));

  if (rows.length === 0) return [];

  const imageRows = await db
    .select({
      id: productImages.id,
      productId: productImages.productId,
      r2KeyBase: productImages.r2KeyBase,
      width: productImages.width,
      height: productImages.height,
      alt: productImages.alt,
      sortOrder: productImages.sortOrder,
      isPrimary: productImages.isPrimary,
    })
    .from(productImages)
    .where(
      inArray(
        productImages.productId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(productImages.sortOrder));

  const imagesByProduct = new Map<string, StoreProductImage[]>();
  for (const image of imageRows) {
    const list = imagesByProduct.get(image.productId) ?? [];
    list.push({
      id: image.id,
      r2KeyBase: image.r2KeyBase,
      width: image.width,
      height: image.height,
      alt: image.alt,
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
    });
    imagesByProduct.set(image.productId, list);
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    inspiredBy: row.inspiredBy,
    description: row.description,
    notesTop: row.notesTop,
    notesHeart: row.notesHeart,
    notesBase: row.notesBase,
    season: parseSeasonJson(row.seasonJson),
    sizeMl: row.sizeMl,
    price: row.price,
    salePrice: row.salePrice,
    stock: row.stock,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    category: {
      id: row.categoryId,
      name: row.categoryName,
      slug: row.categorySlug,
    },
    images: sortProductImages(imagesByProduct.get(row.id) ?? []),
  }));
}
