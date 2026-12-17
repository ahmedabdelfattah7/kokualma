import { describe, expect, it } from "vitest";
import { computeTotals, type CouponRule } from "@/lib/totals";

const lines = [
  { productId: "a", unitPrice: 60000, quantity: 2 }, // 1200 EGP
  { productId: "b", unitPrice: 75000, quantity: 1 }, // 750 EGP
];

describe("computeTotals", () => {
  it("sums lines and adds the zone fee", () => {
    const totals = computeTotals({
      lines,
      coupon: null,
      zoneFee: 5000,
      freeShippingThreshold: null,
    });
    expect(totals).toEqual({
      subtotal: 195000,
      discountTotal: 0,
      shippingFee: 5000,
      total: 200000,
    });
  });

  it("floors percent discounts to whole EGP", () => {
    const coupon: CouponRule = { type: "percent", value: 15, freeShipping: false, minSubtotal: 0 };
    const totals = computeTotals({
      lines: [{ productId: "a", unitPrice: 75550, quantity: 1 }],
      coupon,
      zoneFee: 5000,
      freeShippingThreshold: null,
    });
    // 15% of 755.50 = 113.325 -> floored to 113 EGP = 11300 piasters
    expect(totals.discountTotal).toBe(11300);
    expect(totals.total).toBe(75550 - 11300 + 5000);
  });

  it("never discounts more than the subtotal", () => {
    const coupon: CouponRule = {
      type: "fixed",
      value: 999999,
      freeShipping: false,
      minSubtotal: 0,
    };
    const totals = computeTotals({
      lines: [{ productId: "a", unitPrice: 10000, quantity: 1 }],
      coupon,
      zoneFee: 5000,
      freeShippingThreshold: null,
    });
    expect(totals.discountTotal).toBe(10000);
    expect(totals.total).toBe(5000);
  });

  it("grants free shipping when the coupon says so", () => {
    const coupon: CouponRule = { type: "fixed", value: 1000, freeShipping: true, minSubtotal: 0 };
    const totals = computeTotals({ lines, coupon, zoneFee: 5000, freeShippingThreshold: null });
    expect(totals.shippingFee).toBe(0);
  });

  it("grants free shipping at the threshold based on subtotal minus discount", () => {
    const threshold = 195000;
    const coupon: CouponRule = { type: "fixed", value: 1000, freeShipping: false, minSubtotal: 0 };
    const below = computeTotals({ lines, coupon, zoneFee: 5000, freeShippingThreshold: threshold });
    expect(below.shippingFee).toBe(5000);

    const above = computeTotals({
      lines,
      coupon: null,
      zoneFee: 5000,
      freeShippingThreshold: threshold,
    });
    expect(above.shippingFee).toBe(0);
    expect(above.total).toBe(195000);
  });
});
