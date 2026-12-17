import { and, eq, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { Database } from "@/db";
import { coupons, orderItems, orders, products } from "@/db/schema";
import { NEXT_STATUSES, type OrderStatus } from "@/lib/order-status";
import { audit } from "./audit";

export type StatusResult =
  | { ok: true; restocked: boolean }
  | { ok: false; code: "NOT_FOUND" | "INVALID_TRANSITION" | "CONFLICT" };

/**
 * Moves an order to its next status. Cancelling restores stock and coupon use exactly
 * once: every restore is conditional on the order still having the old status, and the
 * status update is the last statement of the same batch.
 */
export async function changeOrderStatus(
  db: Database,
  orderId: string,
  from: OrderStatus,
  to: OrderStatus,
  adminEmail: string,
  now: number = Date.now(),
): Promise<StatusResult> {
  if (!NEXT_STATUSES[from]?.includes(to)) return { ok: false, code: "INVALID_TRANSITION" };
  const order = (await db.select().from(orders).where(eq(orders.id, orderId)).limit(1))[0];
  if (!order) return { ok: false, code: "NOT_FOUND" };
  if (order.status !== from) return { ok: false, code: "CONFLICT" };

  const stillOld = sql`EXISTS (SELECT 1 FROM ${orders} WHERE ${orders.id} = ${orderId} AND ${orders.status} = ${from})`;
  const restores: BatchItem<"sqlite">[] = [];
  if (to === "cancelled") {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const item of items) {
      if (!item.productId) continue;
      restores.push(
        db
          .update(products)
          .set({ stock: sql`${products.stock} + ${item.quantity}`, updatedAt: now })
          .where(and(eq(products.id, item.productId), stillOld)),
      );
    }
    if (order.couponCode) {
      restores.push(
        db
          .update(coupons)
          .set({ usedCount: sql`MAX(${coupons.usedCount} - 1, 0)`, updatedAt: now })
          .where(and(eq(coupons.code, order.couponCode), stillOld)),
      );
    }
  }
  const update = db
    .update(orders)
    .set({ status: to, updatedAt: now })
    .where(and(eq(orders.id, orderId), eq(orders.status, from)))
    .returning({ id: orders.id });

  const results = await db.batch([...restores, update] as unknown as [
    BatchItem<"sqlite">,
    ...BatchItem<"sqlite">[],
  ]);
  if ((results[restores.length] as unknown[]).length === 0) return { ok: false, code: "CONFLICT" };
  await audit(db, adminEmail, "order.status", "order", orderId, { from, to });
  return { ok: true, restocked: to === "cancelled" };
}
