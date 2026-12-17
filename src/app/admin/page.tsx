import Link from "next/link";
import { and, desc, eq, gte, inArray, lt, lte, or, sql } from "drizzle-orm";
import { OrderTable } from "@/components/admin/order-table";
import { card } from "@/components/admin/ui";
import { emailLogs, orders, products } from "@/db/schema";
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
    .select({ id: products.id, name: products.name, stock: products.stock })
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

  const stats = [
    [t("Orders today"), week.filter((o) => cairoDay.format(o.createdAt) === today).length],
    [t("Orders in 7 days"), week.length],
    [t("Collected revenue"), formatEGP(await sum(["delivered"]))],
    [t("Pending revenue"), formatEGP(await sum(["confirmed", "shipped"]))],
  ];

  return (
    <>
      <h1 className="text-2xl">{t("Overview")}</h1>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className={card}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-2xl" dir="ltr">
              {value}
            </dd>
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
                  {product.name}
                </Link>
                : {product.stock}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <h2 className="text-lg">{t("Latest orders")}</h2>
      <OrderTable rows={latest} t={t} lang={lang} />
    </>
  );
}
