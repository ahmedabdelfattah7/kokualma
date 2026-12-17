"use client";

import { useEffect } from "react";

/** In order of preference: a link inside a card presses the whole card, not itself. */
const TARGETS = ["button, .nav-link", ".panel, .product-card", "main a, header a, footer a"];
/** Keeps a quick tap visible long enough to see. */
const LINGER_MS = 450;

/**
 * Phones have no hover. While a finger is on something (and briefly after a tap) it gets
 * `is-pressed`, which plays the same animation a mouse hover does.
 */
export function TouchPress() {
  useEffect(() => {
    let pressed: Element | null = null;
    const release = (delay: number) => {
      const element = pressed;
      pressed = null;
      if (element) window.setTimeout(() => element.classList.remove("is-pressed"), delay);
    };
    const press = (event: PointerEvent) => {
      if (event.pointerType === "mouse" || !(event.target instanceof Element)) return;
      release(0);
      const target = event.target;
      pressed = TARGETS.map((selector) => target.closest(selector)).find(Boolean) ?? null;
      pressed?.classList.add("is-pressed");
    };
    const lift = () => release(LINGER_MS);
    // The browser cancels the pointer when the touch turns into a scroll.
    const cancel = () => release(0);

    document.addEventListener("pointerdown", press, { passive: true });
    document.addEventListener("pointerup", lift, { passive: true });
    document.addEventListener("pointercancel", cancel, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("pointerup", lift);
      document.removeEventListener("pointercancel", cancel);
    };
  }, []);
  return null;
}
