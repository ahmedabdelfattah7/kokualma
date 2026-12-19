import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ApiForm } from "@/components/admin/api-form";
import { ProductImages } from "@/components/admin/product-images";
import { card, Field, input } from "@/components/admin/ui";
import { categories, productImages, products } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { pick } from "@/lib/i18n";
import { parseSeasonJson, SEASONS } from "@/lib/storefront";
import { requireAdmin } from "@/server/auth/page";

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { db, t, lang } = await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  const product = isNew
    ? undefined
    : (await db.select().from(products).where(eq(products.id, id)).limit(1))[0];
  if (!isNew && !product) notFound();
  const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  const images = isNew
    ? []
    : await db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, id))
        .orderBy(asc(productImages.sortOrder));
  const labels = formLabels(t);
  const season = parseSeasonJson(product?.seasonJson ?? null);
  const egp = (value: number | null | undefined) => (value == null ? "" : value / 100);

  const text = (
    name: string,
    label: string,
    value: string | number | null | undefined,
    dir: "ltr" | "rtl" = "ltr",
  ) => (
    <Field label={t(label)}>
      <input
        name={name}
        defaultValue={value ?? ""}
        dir={dir}
        lang={dir === "rtl" ? "ar" : undefined}
        className={input}
      />
    </Field>
  );

  const area = (
    name: string,
    label: string,
    value: string | null | undefined,
    dir: "ltr" | "rtl",
  ) => (
    <Field label={t(label)}>
      <textarea
        name={name}
        defaultValue={value ?? ""}
        rows={5}
        dir={dir}
        lang={dir === "rtl" ? "ar" : "en"}
        className={input}
      />
    </Field>
  );

  return (
    <>
      <Link href="/admin/products" className="underline">
        {t("Back")}
      </Link>
      <h1 className="text-2xl">
        {product ? pick(lang, product.name, product.nameAr) : t("New product")}
      </h1>
      {product ? (
        <section className={card}>
          <h2 className="mb-3 text-lg">{t("Images")}</h2>
          <ProductImages
            productId={product.id}
            images={images}
            labels={labels}
            text={{
              add: t("Add image"),
              uploading: t("Uploading"),
              main: t("Main image"),
              makeMain: t("Make main"),
              up: t("Move up"),
              down: t("Move down"),
              remove: t("Delete"),
            }}
          />
        </section>
      ) : null}
      <section className={card}>
        <ApiForm
          key={product?.updatedAt ?? "new"}
          url={product ? `/api/admin/products/${product.id}` : "/api/admin/products"}
          method={product ? "PUT" : "POST"}
          redirectTo={product ? undefined : "/admin/products"}
          labels={labels}
        >
          {product ? <input type="hidden" name="updatedAt" value={product.updatedAt} /> : null}
          <p className="text-sm text-muted">
            {t("Empty Arabic fields show the English text in the Arabic store.")}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {text("name", "Name (English)", product?.name)}
            {text("nameAr", "Name (Arabic)", product?.nameAr, "rtl")}
            {text("inspiredBy", "Inspired by (English)", product?.inspiredBy)}
            {text("inspiredByAr", "Inspired by (Arabic)", product?.inspiredByAr, "rtl")}
            {text("notesTop", "Top notes (English)", product?.notesTop)}
            {text("notesTopAr", "Top notes (Arabic)", product?.notesTopAr, "rtl")}
            {text("notesHeart", "Heart notes (English)", product?.notesHeart)}
            {text("notesHeartAr", "Heart notes (Arabic)", product?.notesHeartAr, "rtl")}
            {text("notesBase", "Base notes (English)", product?.notesBase)}
            {text("notesBaseAr", "Base notes (Arabic)", product?.notesBaseAr, "rtl")}
            {area("description", "Description (English)", product?.description, "ltr")}
            {area("descriptionAr", "Description (Arabic)", product?.descriptionAr, "rtl")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {text("slug", "Link name (English)", product?.slug)}
            <Field label={t("Category")}>
              <select name="categoryId" defaultValue={product?.categoryId} className={input}>
                {cats.map((category) => (
                  <option key={category.id} value={category.id}>
                    {pick(lang, category.name, category.nameAr)}
                  </option>
                ))}
              </select>
            </Field>
            {text("price", "Price (EGP)", egp(product?.price))}
            {text("salePrice", "Sale price (EGP)", egp(product?.salePrice))}
            {text("stock", "Stock", product?.stock ?? 0)}
            {text("sizeMl", "Size (ml)", product?.sizeMl)}
            {text("sortOrder", "Sort order", product?.sortOrder ?? 0)}
          </div>
          <div className="grid grid-cols-4 gap-3">
            {SEASONS.map((item) => (
              <Field key={item.key} label={`${t(item.label)} %`}>
                <input
                  name={item.key}
                  defaultValue={season?.[item.key] ?? ""}
                  dir="ltr"
                  className={input}
                />
              </Field>
            ))}
          </div>
          <div className="flex gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="isFeatured" defaultChecked={product?.isFeatured} />
              {t("Featured")}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="isActive" defaultChecked={product?.isActive ?? true} />
              {t("Visible in store")}
            </label>
          </div>
        </ApiForm>
      </section>
    </>
  );
}
