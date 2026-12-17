import type { ORDER_STATUSES } from "@/db/schema";

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The only allowed moves (plan §9). */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};
