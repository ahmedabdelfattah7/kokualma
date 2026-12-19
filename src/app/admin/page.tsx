import Link from "next/link";
import { and, desc, eq, gte, inArray, lt, lte, ne, or, sql } from "drizzle-orm";
import { BarList, ColumnChart } from "@/components/admin/charts";
import { OrderTable } from "@/components/admin/order-table";
import { card } from "@/components/admin/ui";
import { emailLogs, orderItems, orders, ORDER_STATUSES, products } from "@/db/schema";
import { dailyTotals } from "@/lib/daily";
import { pick } from "@/lib/i18n";
import { formatEGP } from "@/lib/money";
import { requireAdmin } from "@/server/auth/page";

const cairoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" });

/** Read once per request; the page is always dynamic. */
const requestTime = async () => Date.now();

export default async function OverviewPage() {
  const { db, t, lang } = await requireAdmin();
  const now = await requestTime();
  const week = await db
    .select({ createdAt: orders.createdAt })
    .from(orders)
    .where(gte(orders.createdAt, now - 7 * 86_400_000));
  const today = cairoDay.format(now);
  const sum = async (statuses: string[]) =>
    (
      await db
        .select({ total: sql<number>`COALESCE(SUM(${orders.total}), 0)` })
        .from(orders)
        .where(inArray(orders.status, statuses))
    )[0]!.total;
  const low = await db
    .select({
      id: products.id,
      name: products.name,
      nameAr: products.nameAr,
      stock: products.stock,
    })
    .from(products)
    .where(and(eq(products.isActive, true), lte(products.stock, 3)))
    .orderBy(products.stock);
  const latest = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8);
  const unsent = await db
    .select({ id: emailLogs.id })
    .from(emailLogs)
    .where(
      or(
        eq(emailLogs.status, "failed"),
        and(eq(emailLogs.status, "pending"), lt(emailLogs.createdAt, now - 600_000)),
      ),
    )
    .limit(1);

  const recent = await db
    .select({ createdAt: orders.createdAt, total: orders.total })
    .from(orders)
    .where(and(gte(orders.createdAt, now - 15 * 86_400_000), ne(orders.status, "cancelled")));
  const days = dailyTotals(recent, now);
  const dayPoint = (day: string) => ({ key: day, label: `${day.slice(8)}/${day.slice(5, 7)}` });
  const byStatus = await db
    .select({ status: orders.status, count: sql<number>`COUNT(*)` })
    .from(orders)
    .groupBy(orders.status);
  const sold = sql<number>`SUM(${orderItems.quantity})`;
  const best = await db
    .select({
      name: orderItems.productNameSnapshot,
      nameAr: sql<string | null>`MAX(${products.nameAr})`,
      units: sold,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(ne(orders.status, "cancelled"))
    .groupBy(orderItems.productNameSnapshot)
    .orderBy(desc(sold))
    .limit(5);

  const stats = [
    [t("Orders today"), week.filter((o) => cairoDay.format(o.createdAt) === today).length],
    [t("Orders in 7 days"), week.length],
    [t("Collected revenue"), formatEGP(await sum(["delivered"]), lang)],
    [t("Pending revenue"), formatEGP(await sum(["confirmed", "shipped"]), lang)],
  ];

  return (
    <>
      <h1 className="text-2xl">{t("Overview")}</h1>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      {unsent.length > 0 ? (
        <p role="alert" className="rounded-xl border border-gold bg-surface p-4">
          {t("Some order emails were not sent.")}
        </p>
      ) : null}
      {low.length > 0 ? (
        <section className={card}>
          <h2 className="text-lg">{t("Low stock")}</h2>
          <ul className="mt-2 text-sm">
            {low.map((product) => (
              <li key={product.id}>
                <Link href={`/admin/products/${product.id}`} className="underline">
                  {pick(lang, product.name, product.nameAr)}
                </Link>
                : {product.stock}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        <ColumnChart
          title={t("Orders per day, last 14 days")}
          points={days.map((d) => ({ ...dayPoint(d.day), value: d.count, text: String(d.count) }))}
        />
        <ColumnChart
          title={t("Order value per day, last 14 days")}
          points={days.map((d) => ({
            ...dayPoint(d.day),
            value: d.total,
            text: formatEGP(d.total, lang),
          }))}
        />
        <BarList
          title={t("Orders by status")}
          empty={t("Nothing here yet.")}
          points={ORDER_STATUSES.map((status) => {
            const count = byStatus.find((row) => row.status === status)?.count ?? 0;
            return { key: status, label: t(status), value: count, text: String(count) };
          })}
        />
        <BarList
          title={t("Best sellers (units)")}
          empty={t("Nothing here yet.")}
          points={best.map((row) => ({
            key: row.name,
            label: pick(lang, row.name, row.nameAr),
            value: row.units,
            text: String(row.units),
          }))}
        />
      </div>
      <h2 className="text-lg">{t("Latest orders")}</h2>
      <OrderTable rows={latest} t={t} lang={lang} />
    </>
  );
}
