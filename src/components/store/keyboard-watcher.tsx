"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const NON_TEXT = /^(checkbox|radio|button|submit|reset|range|file|color|image)$/;

/**
 * Sets `data-keyboard="open"` on <html> while a text field has focus on a touch screen.
 * Bars pinned to the bottom (`.dock`) hide then, so they do not sit on top of the keyboard.
 */
export function KeyboardWatcher() {
  const pathname = usePathname();
  // Also re-checked on every page change: a focused field that is removed fires no focusout.
  useEffect(() => {
    const root = document.documentElement;
    const coarse = window.matchMedia("(pointer: coarse)");
    const update = () => {
      const el = document.activeElement;
      const typing =
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLInputElement && !NON_TEXT.test(el.type));
      if (typing && coarse.matches) root.dataset.keyboard = "open";
      else delete root.dataset.keyboard;
    };
    // Moving from one field to the next fires focusout then focusin: wait a beat.
    const later = () => window.setTimeout(update, 60);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", later);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", later);
      delete root.dataset.keyboard;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pathname` only re-runs the check
  }, [pathname]);
  return null;
}
