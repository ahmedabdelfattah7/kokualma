"use client";

import { useLocale } from "@/components/store/locale";
import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/cart";
import type { Quote } from "@/server/services/quote";

/** Asks the server to price the cart; refetches when the cart, governorate or code changes. */
export function useQuote(items: CartItem[], governorate = "", couponCode = "") {
  const [state, setState] = useState<{ key: string; quote: Quote | null; error: string | null }>({
    key: "",
    quote: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const locale = useLocale();
  const body = JSON.stringify({
    items,
    ...(locale === "ar" ? { locale } : {}),
    ...(governorate ? { governorate } : {}),
    ...(couponCode ? { couponCode } : {}),
  });
  const key = `${attempt}:${body}`;

  useEffect(() => {
    if (items.length === 0) return;
    const controller = new AbortController();
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("quote");
        setState({ key, quote: (await response.json()) as Quote, error: null });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({
          key,
          quote: null,
          error: "We could not load your cart. Check your connection.",
        });
      });
    return () => controller.abort();
  }, [key, body, items.length]);

  return {
    quote: state.quote,
    error: state.key === key ? state.error : null,
    loading: state.key !== key,
    refresh: () => setAttempt((value) => value + 1),
  };
}
