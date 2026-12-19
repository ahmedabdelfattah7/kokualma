import { describe, expect, it } from "vitest";
import {
  addToCart,
  cartCount,
  clampToStock,
  parseCart,
  removeFromCart,
  roomLeft,
  setQuantity,
} from "@/lib/cart";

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

  it("never goes above stock when adding", () => {
    let items = addToCart([], "a", 5, 3);
    expect(items).toEqual([{ productId: "a", quantity: 3 }]);
    items = addToCart(items, "a", 2, 3);
    expect(items).toEqual([{ productId: "a", quantity: 3 }]);
    expect(roomLeft(items, "a", 3)).toBe(0);
    expect(roomLeft(items, "b", 4)).toBe(4);
    expect(roomLeft([], "c", 99)).toBe(10);
  });

  it("lowers an over-stock cart but never raises a line", () => {
    const items = [
      { productId: "a", quantity: 6 },
      { productId: "b", quantity: 1 },
    ];
    expect(
      clampToStock(
        items,
        new Map([
          ["a", 2],
          ["b", 5],
        ]),
      ),
    ).toEqual([
      { productId: "a", quantity: 2 },
      { productId: "b", quantity: 1 },
    ]);
  });
});
