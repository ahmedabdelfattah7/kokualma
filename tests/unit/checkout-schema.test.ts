import { describe, expect, it } from "vitest";
import { checkoutRequestSchema, mergeCheckoutItems } from "@/lib/schemas/checkout";

describe("mergeCheckoutItems", () => {
  it("merges duplicate lines before applying limits", () => {
    const result = mergeCheckoutItems([
      { productId: "b", quantity: 4 },
      { productId: "a", quantity: 3 },
      { productId: "b", quantity: 6 },
    ]);
    expect(result).toEqual({
      ok: true,
      items: [
        { productId: "a", quantity: 3 },
        { productId: "b", quantity: 10 },
      ],
    });
  });

  it("rejects more than 10 units of one product after merging", () => {
    const result = mergeCheckoutItems([
      { productId: "a", quantity: 6 },
      { productId: "a", quantity: 5 },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("QTY_LIMIT");
  });

  it("rejects more than 20 distinct lines", () => {
    const items = Array.from({ length: 21 }, (_, i) => ({ productId: `p${i}`, quantity: 1 }));
    const result = mergeCheckoutItems(items);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("TOO_MANY_LINES");
  });
});

describe("checkoutRequestSchema", () => {
  const valid = {
    idempotencyKey: "test-idempotency-key-0001",
    expectedTotal: 200000,
    items: [{ productId: "01TEST00000000000000000001", quantity: 2 }],
    customer: {
      name: "Test Customer",
      phone: "01012345678",
      email: "",
      governorate: "Cairo",
      city: "Test City",
      address: "1 Test Street, Test District",
      notes: "",
    },
  };

  it("accepts a valid request and normalizes empty optional fields", () => {
    const parsed = checkoutRequestSchema.parse(valid);
    expect(parsed.customer.email).toBeUndefined();
    expect(parsed.customer.notes).toBeUndefined();
  });

  it("uppercases coupon codes", () => {
    const parsed = checkoutRequestSchema.parse({ ...valid, couponCode: "welcome15" });
    expect(parsed.couponCode).toBe("WELCOME15");
  });

  it("rejects invalid email, short address and bad quantity", () => {
    expect(
      checkoutRequestSchema.safeParse({
        ...valid,
        customer: { ...valid.customer, email: "not-an-email" },
      }).success,
    ).toBe(false);
    expect(
      checkoutRequestSchema.safeParse({
        ...valid,
        customer: { ...valid.customer, address: "abc" },
      }).success,
    ).toBe(false);
    expect(
      checkoutRequestSchema.safeParse({
        ...valid,
        items: [{ productId: "p1", quantity: 0 }],
      }).success,
    ).toBe(false);
    expect(checkoutRequestSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
  });

  it("rejects non-integer expected totals", () => {
    expect(checkoutRequestSchema.safeParse({ ...valid, expectedTotal: 1999.5 }).success).toBe(
      false,
    );
  });
});
