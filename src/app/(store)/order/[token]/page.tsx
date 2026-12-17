import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { formatEGP } from "@/lib/money";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/payment";
import { readTransferDestinations } from "@/server/services/quote";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // Looked up by the random token only, never by the guessable order number.
  if (!/^[0-9a-f]{48}$/.test(token)) notFound();
  const db = await getDb();
  const order = (await db.select().from(orders).where(eq(orders.publicToken, token)).limit(1))[0];
  if (!order) notFound();
  const lines = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const method = order.paymentMethod as PaymentMethod;
  const sendTo = method === "cod" ? null : (await readTransferDestinations(db))[method];

  return (
    <main id="main" className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">Thank you</h1>
      <p className="mt-3 text-center">
        Your order <strong>{order.orderNumber}</strong> has been received.
      </p>

      {method === "cod" ? (
        <p className="mt-6 rounded-lg border border-hairline bg-surface p-5 text-center">
          Please have <strong>{formatEGP(order.total)}</strong> ready in cash on delivery.
        </p>
      ) : order.status === "pending" ? (
        <div className="mt-6 rounded-lg border border-gold bg-surface p-5 text-center">
          <p>
            Send <strong>{formatEGP(order.total)}</strong> by {PAYMENT_LABELS[method]}
            {sendTo ? (
              <>
                {" "}
                to <strong dir="ltr">{sendTo}</strong>
              </>
            ) : null}
            .
          </p>
          <p className="mt-2 text-sm text-muted">
            Keep a screenshot of the transfer and mention {order.orderNumber}. We confirm your order
            once the money arrives.
          </p>
        </div>
      ) : null}

      <ul className="mt-8 divide-y divide-hairline border-y border-hairline">
        {lines.map((line) => (
          <li key={line.id} className="flex justify-between gap-4 py-3">
            <span>
              {line.productNameSnapshot} × {line.quantity}
            </span>
            <span>{formatEGP(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1">
        {order.discountTotal > 0 ? (
          <div className="flex justify-between">
            <dt>Discount</dt>
            <dd>−{formatEGP(order.discountTotal)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{order.shippingFee === 0 ? "Free" : formatEGP(order.shippingFee)}</dd>
        </div>
        <div className="flex justify-between text-xl">
          <dt>Total</dt>
          <dd>{formatEGP(order.total)}</dd>
        </div>
      </dl>
      <p className="mt-10 text-center">
        <Link href="/shop" className="underline">
          Continue shopping
        </Link>
      </p>
    </main>
  );
}
