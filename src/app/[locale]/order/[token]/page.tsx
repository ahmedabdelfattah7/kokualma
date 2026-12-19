import type { Metadata } from "next";
import { Link } from "@/components/store/locale";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { pick } from "@/lib/i18n";
import { formatEGP } from "@/lib/money";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/payment";
import { pageLocale } from "@/server/locale";
import { readTransferDestinations } from "@/server/services/quote";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { t } = await pageLocale(params);
  return {
    title: t("Your order"),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function OrderPage({ params }: Props) {
  const { locale, t } = await pageLocale(params);
  const money = (value: number) => formatEGP(value, locale);
  const { token } = await params;
  // Looked up by the random token only, never by the guessable order number.
  if (!/^[0-9a-f]{48}$/.test(token)) notFound();
  const db = await getDb();
  const order = (await db.select().from(orders).where(eq(orders.publicToken, token)).limit(1))[0];
  if (!order) notFound();
  // The saved English name, shown in Arabic when the product has one.
  const lines = await db
    .select({
      id: orderItems.id,
      name: orderItems.productNameSnapshot,
      nameAr: products.nameAr,
      quantity: orderItems.quantity,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, order.id));
  const method = order.paymentMethod as PaymentMethod;
  const sendTo = method === "cod" ? null : (await readTransferDestinations(db))[method];

  return (
    <main id="main" className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">{t("Thank you")}</h1>
      <p className="mt-3 text-center">
        {t("Your order")} <strong dir="ltr">{order.orderNumber}</strong> {t("has been received.")}
      </p>

      {method === "cod" ? (
        <p className="mt-6 rounded-lg border border-hairline bg-surface p-5 text-center">
          {t("Please have")} <strong>{money(order.total)}</strong> {t("ready in cash on delivery.")}
        </p>
      ) : order.status === "pending" ? (
        <div className="mt-6 rounded-lg border border-gold bg-surface p-5 text-center">
          <p>
            {t("Send")} <strong>{money(order.total)}</strong> {t("by")} {t(PAYMENT_LABELS[method])}
            {sendTo ? (
              <>
                {" "}
                {t("to")} <strong dir="ltr">{sendTo}</strong>
              </>
            ) : null}
            .
          </p>
          <p className="mt-2 text-sm text-muted">
            {t(
              "Keep a screenshot of the transfer and mention {number}. We confirm your order once the money arrives.",
              { number: order.orderNumber },
            )}
          </p>
        </div>
      ) : null}

      <ul className="mt-8 divide-y divide-hairline border-y border-hairline">
        {lines.map((line) => (
          <li key={line.id} className="flex justify-between gap-4 py-3">
            <span>
              {pick(locale, line.name, line.nameAr)} × {line.quantity}
            </span>
            <span>{money(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1">
        {order.discountTotal > 0 ? (
          <div className="flex justify-between">
            <dt>{t("Discount")}</dt>
            <dd>−{money(order.discountTotal)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt>{t("Delivery")}</dt>
          <dd>{order.shippingFee === 0 ? t("Free") : money(order.shippingFee)}</dd>
        </div>
        <div className="flex justify-between text-xl">
          <dt>{t("Total")}</dt>
          <dd>{money(order.total)}</dd>
        </div>
      </dl>
      <p className="mt-10 text-center">
        <Link href="/shop" className="underline">
          {t("Continue shopping")}
        </Link>
      </p>
    </main>
  );
}
