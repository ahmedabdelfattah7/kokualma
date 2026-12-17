import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ApiForm } from "@/components/admin/api-form";
import { ProductImages } from "@/components/admin/product-images";
import { card, Field, input } from "@/components/admin/ui";
import { categories, productImages, products } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { parseSeasonJson, SEASONS } from "@/lib/storefront";
import { requireAdmin } from "@/server/auth/page";

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { db, t } = await requireAdmin();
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
    ltr = true,
  ) => (
    <Field label={t(label)}>
      <input name={name} defaultValue={value ?? ""} dir={ltr ? "ltr" : "auto"} className={input} />
    </Field>
  );

  return (
    <>
      <Link href="/admin/products" className="underline">
        {t("Back")}
      </Link>
      <h1 className="text-2xl">{product?.name ?? t("New product")}</h1>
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
          <div className="grid gap-3 sm:grid-cols-2">
            {text("name", "Name", product?.name, false)}
            {text("slug", "Link name (English)", product?.slug)}
            <Field label={t("Category")}>
              <select name="categoryId" defaultValue={product?.categoryId} className={input}>
                {cats.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            {text("inspiredBy", "Inspired by", product?.inspiredBy, false)}
            {text("price", "Price (EGP)", egp(product?.price))}
            {text("salePrice", "Sale price (EGP)", egp(product?.salePrice))}
            {text("stock", "Stock", product?.stock ?? 0)}
            {text("sizeMl", "Size (ml)", product?.sizeMl)}
            {text("notesTop", "Top notes", product?.notesTop, false)}
            {text("notesHeart", "Heart notes", product?.notesHeart, false)}
            {text("notesBase", "Base notes", product?.notesBase, false)}
            {text("sortOrder", "Sort order", product?.sortOrder ?? 0)}
          </div>
          <Field label={t("Description")}>
            <textarea
              name="description"
              defaultValue={product?.description ?? ""}
              rows={5}
              dir="auto"
              className={input}
            />
          </Field>
          <div className="grid grid-cols-4 gap-3">
            {SEASONS.map((item) => (
              <Field key={item.key} label={`${item.label} %`}>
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
