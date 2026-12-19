import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ActionButton, ApiForm } from "@/components/admin/api-form";
import { PrintButton } from "@/components/admin/toolbar";
import { card, dateTime, input, Table } from "@/components/admin/ui";
import { emailLogs, orderItems, orders, products, shippingZones } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { pick } from "@/lib/i18n";
import { formatEGP } from "@/lib/money";
import { NEXT_STATUSES, type OrderStatus } from "@/lib/order-status";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/payment";
import { requireAdmin } from "@/server/auth/page";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { db, t, lang } = await requireAdmin();
  const { id } = await params;
  const order = (await db.select().from(orders).where(eq(orders.id, id)).limit(1))[0];
  if (!order) notFound();
  const items = await db
    .select({
      id: orderItems.id,
      name: orderItems.productNameSnapshot,
      nameAr: products.nameAr,
      quantity: orderItems.quantity,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, id));
  const zone = (
    await db
      .select({ nameAr: shippingZones.governorateAr })
      .from(shippingZones)
      .where(eq(shippingZones.governorate, order.governorate))
      .limit(1)
  )[0];
  const emails = await db
    .select()
    .from(emailLogs)
    .where(eq(emailLogs.orderId, id))
    .orderBy(asc(emailLogs.createdAt));
  const labels = formLabels(t);
  const status = order.status as OrderStatus;
  const method = order.paymentMethod as PaymentMethod;
  const api = `/api/admin/orders/${order.id}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">
          {t("Order")} <span dir="ltr">{order.orderNumber}</span>
        </h1>
        <PrintButton label={t("Print")} />
      </div>
      <p>
        {dateTime(order.createdAt, lang)} · {t("Status")}: <strong>{t(order.status)}</strong> ·{" "}
        {t("Payment")}: <strong>{t(PAYMENT_LABELS[method])}</strong>
      </p>
      {method !== "cod" && status === "pending" ? (
        <p className="rounded-xl border border-gold bg-surface p-4">
          {t("Check that the money arrived before confirming.")}
        </p>
      ) : null}
      {NEXT_STATUSES[status].length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <span className="text-sm">{t("Mark as")}</span>
          {NEXT_STATUSES[status].map((next) => (
            <ActionButton
              key={next}
              url={`${api}/status`}
              method="PATCH"
              body={{ from: status, to: next }}
              labels={labels}
              confirm
            >
              {t(next)}
            </ActionButton>
          ))}
        </div>
      ) : null}

      <section className={card}>
        <h2 className="text-lg">{t("Customer")}</h2>
        <p className="mt-2">{order.customerName}</p>
        <p dir="ltr" className="text-start">
          {order.customerPhone}
        </p>
        {order.customerEmail ? <p>{order.customerEmail}</p> : null}
        <p className="mt-2 flex gap-4 print:hidden">
          <a className="underline" href={`tel:${order.customerPhone}`}>
            {t("Call")}
          </a>
          <a
            className="underline"
            href={`https://wa.me/${order.customerPhone.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("WhatsApp")}
          </a>
        </p>
        <h3 className="mt-4 font-semibold">{t("Address")}</h3>
        <p className="whitespace-pre-line">
          {pick(lang, order.governorate, zone?.nameAr ?? null)}, {order.city}
          {"\n"}
          {order.address}
        </p>
        {order.notes ? (
          <>
            <h3 className="mt-4 font-semibold">{t("Customer notes")}</h3>
            <p className="whitespace-pre-line">{order.notes}</p>
          </>
        ) : null}
      </section>

      <Table head={[t("Items"), "×", t("Total")]}>
        {items.map((item) => (
          <tr key={item.id}>
            <td>{pick(lang, item.name, item.nameAr)}</td>
            <td>{item.quantity}</td>
            <td>{formatEGP(item.lineTotal, lang)}</td>
          </tr>
        ))}
        {[
          [t("Subtotal"), order.subtotal],
          [t("Discount"), -order.discountTotal],
          [t("Delivery"), order.shippingFee],
          [t("Total"), order.total],
        ].map(([label, value]) => (
          <tr key={label}>
            <td colSpan={2}>{label}</td>
            <td>{formatEGP(value as number, lang)}</td>
          </tr>
        ))}
      </Table>

      <div className="print:hidden">
        <ApiForm url={`${api}/note`} method="PATCH" labels={labels}>
          <label className="block text-sm">
            {t("Internal note")}
            <textarea
              name="internalNote"
              defaultValue={order.internalNote ?? ""}
              maxLength={1000}
              rows={3}
              className={input}
            />
          </label>
        </ApiForm>
        <h2 className="mt-6 text-lg">{t("Emails")}</h2>
        <ul className="my-2 text-sm">
          {emails.map((log) => (
            <li key={log.id} dir="ltr" className="text-start">
              {log.kind} → {log.recipient}: {log.status}
              {log.error ? ` (${log.error})` : ""}
            </li>
          ))}
        </ul>
        <ActionButton url={`${api}/resend`} labels={labels} confirm>
          {t("Send emails again")}
        </ActionButton>
      </div>
    </>
  );
}
