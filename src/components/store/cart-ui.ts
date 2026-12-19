"use client";

import { useSyncExternalStore } from "react";

/** What the "added to cart" sheet shows straight away; the subtotal comes from the server. */
export interface AddedItem {
  productId: string;
  name: string;
  image: { r2KeyBase: string; width: number; height: number } | null;
}

interface UiState {
  /** Counts every add, so the cart badge can pop once per add (and not on page load). */
  pops: number;
  added: AddedItem | null;
  /** False while the sheet slides away; it unmounts once `added` is cleared. */
  open: boolean;
  stockNotice: string | null;
}

let state: UiState = { pops: 0, added: null, open: false, stockNotice: null };
const listeners = new Set<() => void>();
let timer: number | undefined;

function set(next: Partial<UiState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Badge pops now; the sheet follows a beat later so the button's "Added" is seen first. */
export function announceAdded(item: AddedItem): void {
  set({ pops: state.pops + 1 });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => set({ added: item, open: true }), reducedMotion() ? 0 : 180);
}

export function dismissAdded(): void {
  window.clearTimeout(timer);
  if (state.added && state.open) set({ open: false });
}

export function clearAdded(): void {
  if (!state.open) set({ added: null });
}

export function setStockNotice(message: string | null): void {
  if (state.stockNotice !== message) set({ stockNotice: message });
}

const serverState: UiState = { pops: 0, added: null, open: false, stockNotice: null };

export function useCartUi(): UiState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}
