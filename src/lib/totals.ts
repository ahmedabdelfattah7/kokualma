/**
 * Pure totals calculation (KUKOALMA_AGENT_PLAN.md §9). All values are integer piasters.
 * The server is the only caller of this for real orders.
 */

export interface PricedLine {
  productId: string;
  unitPrice: number;
  quantity: number;
}

export interface CouponRule {
  type: "percent" | "fixed";
  /** percent: whole percent (e.g. 15). fixed: piasters. */
  value: number;
  freeShipping: boolean;
  minSubtotal: number;
}

export interface TotalsInput {
  lines: readonly PricedLine[];
  /** Already validated as eligible for this cart (active, not expired, min subtotal met). */
  coupon: CouponRule | null;
  /** Fee for the chosen governorate. Must be non-null; null fees cannot be ordered to. */
  zoneFee: number;
  /** From settings; null/undefined means no free-shipping threshold. */
  freeShippingThreshold: number | null;
}

export interface Totals {
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
}

export function computeTotals(input: TotalsInput): Totals {
  const subtotal = input.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  let discountTotal = 0;
  if (input.coupon) {
    if (input.coupon.type === "percent") {
      // Floored to whole EGP, then converted back to piasters.
      discountTotal = Math.floor((subtotal * input.coupon.value) / 100 / 100) * 100;
    } else {
      discountTotal = input.coupon.value;
    }
    discountTotal = Math.min(Math.max(discountTotal, 0), subtotal);
  }

  const afterDiscount = subtotal - discountTotal;
  const qualifiesFreeShipping =
    Boolean(input.coupon?.freeShipping) ||
    (input.freeShippingThreshold != null &&
      input.freeShippingThreshold >= 0 &&
      afterDiscount >= input.freeShippingThreshold);

  const shippingFee = qualifiesFreeShipping ? 0 : input.zoneFee;
  const total = afterDiscount + shippingFee;

  return { subtotal, discountTotal, shippingFee, total };
}
