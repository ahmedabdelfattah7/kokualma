"use client";

import { useT } from "@/components/store/locale";
import { useEffect, useRef, useState } from "react";
import { announceAdded, type AddedItem } from "@/components/store/cart-ui";
import { updateCart, useCart } from "@/components/store/cart-store";
import { addToCart, roomLeft } from "@/lib/cart";

export interface AddTarget extends AddedItem {
  /** Most that can be ordered: stock capped at the per-product limit. */
  maxQty: number;
}

/** Adds to the cart without ever going above stock, and says so when it had to stop. */
export function useAddToCart(target: AddTarget) {
  const items = useCart();
  const t = useT();
  const [added, setAdded] = useState(false);
  const [limit, setLimit] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const limitTimer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(limitTimer.current);
    },
    [],
  );

  const room = roomLeft(items, target.productId, target.maxQty);

  /** `announce` false skips the "added" sheet, for Buy now, which leaves the page. */
  function add(quantity = 1, announce = true): boolean {
    const say = (message: string | null) => {
      setLimit(message);
      window.clearTimeout(limitTimer.current);
      if (message) limitTimer.current = window.setTimeout(() => setLimit(null), 5000);
    };
    if (room === 0) {
      say(
        target.maxQty < 10
          ? t("Only {n} available, and they are already in your cart.", { n: target.maxQty })
          : t("You have the most you can order in your cart."),
      );
      return false;
    }
    const count = Math.min(quantity, room);
    setLimit(
      count < quantity
        ? t("Only {n} available. We added {count}.", { n: target.maxQty, count })
        : null,
    );
    updateCart((current) => addToCart(current, target.productId, count, target.maxQty));
    if (announce) {
      announceAdded({ productId: target.productId, name: target.name, image: target.image });
    }
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1800);
    return true;
  }

  return { add, added, limit, room, inCart: items.some((i) => i.productId === target.productId) };
}
