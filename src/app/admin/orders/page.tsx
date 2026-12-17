import { and, desc, eq, like, or } from "drizzle-orm";
import { button } from "@/components/admin/api-form";
import { OrderTable } from "@/components/admin/order-table";
import { input } from "@/components/admin/ui";
import { orders, ORDER_STATUSES } from "@/db/schema";
import { requireAdmin } from "@/server/auth/page";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { db, t, lang } = await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 40);
  const status = ORDER_STATUSES.find((value) => value === params.status);
  // Phones are stored as +20…, so a leading 0 typed by the owner is dropped.
  const digits = q.replace(/^0/, "");
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        status ? eq(orders.status, status) : undefined,
        q
          ? or(like(orders.orderNumber, `%${q}%`), like(orders.customerPhone, `%${digits}%`))
          : undefined,
      ),
    )
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return (
    <>
      <h1 className="text-2xl">{t("Orders")}</h1>
      <form className="flex flex-wrap items-end gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder={t("Order number or phone")}
          aria-label={t("Order number or phone")}
          className={`${input} mt-0 max-w-xs`}
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label={t("Status")}
          className={`${input} mt-0 max-w-48`}
        >
          <option value="">{t("All statuses")}</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </select>
        <button type="submit" className={button}>
          {t("Search")}
        </button>
      </form>
      <OrderTable rows={rows} t={t} lang={lang} />
    </>
  );
}
