import { describe, expect, it } from "vitest";
import { addToCart, cartCount, parseCart, removeFromCart, setQuantity } from "@/lib/cart";

describe("cart", () => {
  it("adds, merges, caps and removes lines", () => {
    let items = addToCart([], "a", 2);
    items = addToCart(items, "a", 20);
    expect(items).toEqual([{ productId: "a", quantity: 10 }]);
    items = setQuantity(addToCart(items, "b"), "a", 0);
    expect(cartCount(items)).toBe(2);
    expect(removeFromCart(items, "a")).toEqual([{ productId: "b", quantity: 1 }]);
  });

  it("ignores damaged storage and never keeps prices", () => {
    expect(parseCart("not json")).toEqual([]);
    expect(parseCart('{"a":1}')).toEqual([]);
    expect(
      parseCart('[{"productId":"a","quantity":3,"price":1},null,{"productId":"b","quantity":-1}]'),
    ).toEqual([{ productId: "a", quantity: 3 }]);
  });
});
