import { asc } from "drizzle-orm";
import { ActionButton, ApiForm } from "@/components/admin/api-form";
import { card, Field, input } from "@/components/admin/ui";
import { categories } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { requireAdmin } from "@/server/auth/page";

export default async function CategoriesPage() {
  const { db, t } = await requireAdmin();
  const rows = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  const labels = formLabels(t);
  const blank = {
    id: "",
    name: "",
    nameAr: "",
    slug: "",
    sortOrder: rows.length + 1,
    isActive: true,
  };

  return (
    <>
      <h1 className="text-2xl">{t("Categories")}</h1>
      {[...rows, blank].map((category) => (
        <section key={`${category.id}:${rows.length}`} className={card}>
          {category.id ? null : <h2 className="mb-3 text-lg">{t("New category")}</h2>}
          <ApiForm
            url={category.id ? `/api/admin/categories/${category.id}` : "/api/admin/categories"}
            method={category.id ? "PUT" : "POST"}
            labels={labels}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("Name (English)")}>
                <input
                  name="name"
                  required
                  defaultValue={category.name}
                  dir="ltr"
                  className={input}
                />
              </Field>
              <Field label={t("Name (Arabic)")}>
                <input
                  name="nameAr"
                  defaultValue={category.nameAr ?? ""}
                  dir="rtl"
                  lang="ar"
                  className={input}
                />
              </Field>
              <Field label={t("Link name (English)")}>
                <input
                  name="slug"
                  required
                  defaultValue={category.slug}
                  dir="ltr"
                  className={input}
                />
              </Field>
              <Field label={t("Sort order")}>
                <input
                  name="sortOrder"
                  required
                  defaultValue={category.sortOrder}
                  dir="ltr"
                  className={input}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isActive" defaultChecked={category.isActive} />
              {t("Visible in store")}
            </label>
          </ApiForm>
          {category.id ? (
            <div className="mt-3">
              <ActionButton
                url={`/api/admin/categories/${category.id}`}
                method="DELETE"
                labels={labels}
                confirm
              >
                {t("Delete")}
              </ActionButton>
            </div>
          ) : null}
        </section>
      ))}
    </>
  );
}
