import Link from "next/link";
import { asc, like, or } from "drizzle-orm";
import { button } from "@/components/admin/api-form";
import { input, Table } from "@/components/admin/ui";
import { products } from "@/db/schema";
import { pick } from "@/lib/i18n";
import { formatEGP } from "@/lib/money";
import { requireAdmin } from "@/server/auth/page";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { db, t, lang } = await requireAdmin();
  const q = ((await searchParams).q ?? "").trim().slice(0, 40);
  const rows = await db
    .select()
    .from(products)
    .where(
      q
        ? or(
            like(products.name, `%${q}%`),
            like(products.nameAr, `%${q}%`),
            like(products.inspiredBy, `%${q}%`),
          )
        : undefined,
    )
    .orderBy(asc(products.sortOrder), asc(products.name));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">{t("Products")}</h1>
        <Link href="/admin/products/new" className={button}>
          {t("New product")}
        </Link>
      </div>
      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q}
          aria-label={t("Search")}
          className={`${input} mt-0 max-w-xs`}
        />
        <button type="submit" className={button}>
          {t("Search")}
        </button>
      </form>
      <Table head={[t("Name"), t("Price (EGP)"), t("Stock"), t("Visible in store")]}>
        {rows.map((product) => (
          <tr key={product.id}>
            <td>
              <Link href={`/admin/products/${product.id}`} className="font-semibold underline">
                {pick(lang, product.name, product.nameAr)}
              </Link>
            </td>
            <td dir="ltr">{formatEGP(product.salePrice ?? product.price, lang)}</td>
            <td>{product.stock}</td>
            <td>{product.isActive ? "✓" : "—"}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
