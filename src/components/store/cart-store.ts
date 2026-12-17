"use client";

import { useSyncExternalStore } from "react";
import { parseCart, type CartItem } from "@/lib/cart";

const KEY = "kukoalma-cart";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let memory: string | null = null;
let cachedRaw: string | null = null;
let cached: CartItem[] = EMPTY;

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

function snapshot(): CartItem[] {
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseCart(raw);
  }
  return cached;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function updateCart(change: (items: CartItem[]) => CartItem[]): void {
  memory = JSON.stringify(change(snapshot()));
  try {
    window.localStorage.setItem(KEY, memory);
  } catch {
    // Storage blocked: the cart lives for this tab only.
  }
  listeners.forEach((listener) => listener());
}

/** Empty on the server and during hydration, so markup always matches. */
export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
