"use client";

import { useT } from "@/components/store/locale";
import { useEffect, useState } from "react";
import { CheckoutForm } from "@/components/store/checkout-form";
import type { PaymentMethod } from "@/lib/payment";

interface Options {
  governorates: { name: string; nameAr: string | null; deliverable: boolean }[];
  methods: PaymentMethod[];
}

export function CheckoutLoader() {
  const t = useT();
  const [options, setOptions] = useState<Options | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/checkout/options")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("options"))))
      .then((data) => setOptions(data as Options))
      .catch(() => setFailed(true));
  }, []);

  if (failed) {
    return (
      <p role="alert" className="mt-10 text-center text-muted">
        {t("We could not load checkout. Please reload the page.")}
      </p>
    );
  }
  if (!options) return <p className="mt-10 text-center text-muted">{t("Loading…")}</p>;
  return (
    <CheckoutForm
      {...options}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null}
    />
  );
}
