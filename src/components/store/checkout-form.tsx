"use client";

import { Link, useLocale, useLocaleRouter, useT } from "@/components/store/locale";
import { useRef, useState } from "react";
import { CartLines, lineProblem } from "@/components/store/cart-lines";
import { updateCart, useCart, useHydrated } from "@/components/store/cart-store";
import { useCartUi } from "@/components/store/cart-ui";
import { useStockClamp } from "@/components/store/use-stock-clamp";
import { Turnstile } from "@/components/store/turnstile";
import { useQuote } from "@/components/store/use-quote";
import { pick } from "@/lib/i18n";
import { formatEGP } from "@/lib/money";
import { cartCount } from "@/lib/cart";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/payment";
import { normalizeEgyptianPhone } from "@/lib/phone";

const field =
  "mt-1.5 w-full rounded-lg border border-hairline bg-surface px-3.5 py-3 text-base text-ink";

const EMPTY = {
  name: "",
  phone: "",
  email: "",
  governorate: "",
  city: "",
  address: "",
  notes: "",
};

export function CheckoutForm({
  governorates,
  methods,
  turnstileSiteKey,
}: {
  governorates: { name: string; nameAr: string | null; deliverable: boolean }[];
  methods: PaymentMethod[];
  turnstileSiteKey: string | null;
}) {
  const router = useLocaleRouter();
  const t = useT();
  const locale = useLocale();
  const money = (value: number) => formatEGP(value, locale);
  const items = useCart();
  const hydrated = useHydrated();
  const [customer, setCustomer] = useState(EMPTY);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [codeInput, setCodeInput] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [token, setToken] = useState("");
  const [widget, setWidget] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Same key while retrying one attempt; a new key when anything in the order changes. */
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  const {
    quote,
    error: quoteError,
    loading,
    refresh,
  } = useQuote(items, customer.governorate, couponCode);
  const { stockNotice } = useCartUi();
  useStockClamp(quote);

  if (!hydrated || placed) {
    return (
      <p className="mt-10 text-center text-muted">{placed ? t("Order placed…") : t("Loading…")}</p>
    );
  }
  if (items.length === 0) {
    return (
      <p className="mt-10 text-center text-muted">
        {t("Your cart is empty.")}{" "}
        <Link href="/shop" className="underline">
          {t("Shop all fragrances")}
        </Link>
      </p>
    );
  }

  const itemCount = cartCount(items);
  const blocked = !quote || quote.lines.some((line) => lineProblem(line, t));
  // With no governorate chosen the button stays usable, so the browser points at the empty field.
  const disabled =
    submitting || blocked || loading || (quote?.total == null && Boolean(customer.governorate));
  const zoneMissing = Boolean(customer.governorate) && !loading && quote?.shippingFee == null;

  const set = (name: keyof typeof EMPTY) => ({
    name,
    value: customer[name],
    onChange: (event: { target: { value: string } }) =>
      setCustomer((current) => ({ ...current, [name]: event.target.value })),
    className: field,
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || !quote || quote.total == null) return;
    if (!normalizeEgyptianPhone(customer.phone)) {
      setError("Please enter a valid Egyptian mobile number, for example 01012345678.");
      return;
    }
    if (turnstileSiteKey && !token) {
      setError("Please wait for the security check to finish.");
      return;
    }
    const order = {
      items,
      customer,
      paymentMethod,
      expectedTotal: quote.total,
      ...(quote.coupon?.applied ? { couponCode: quote.coupon.code } : {}),
    };
    const signature = JSON.stringify(order);
    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, key: crypto.randomUUID() };
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...order,
          idempotencyKey: attempt.current.key,
          ...(token ? { turnstileToken: token } : {}),
        }),
      });
      const result = (await response.json()) as {
        publicToken?: string;
        error?: { message: string; fields?: { path: string; message: string }[] };
      };
      if (response.ok && result.publicToken) {
        setPlaced(true);
        updateCart(() => []);
        router.push(`/order/${result.publicToken}`);
        return;
      }
      const fields = result.error?.fields
        ?.map((item) => t(item.path.split(".").pop() ?? ""))
        .join("، ");
      setError(
        `${t(result.error?.message ?? "We could not place your order.")}${fields ? ` (${fields})` : ""}`,
      );
      refresh();
    } catch {
      setError("We could not reach the store. Check your connection and try again.");
    }
    setToken("");
    setWidget((value) => value + 1);
    setSubmitting(false);
  }

  return (
    <form
      id="checkout-form"
      onSubmit={submit}
      className="mt-6 grid gap-10 pb-6 sm:mt-10 lg:grid-cols-[1.1fr_0.9fr] lg:pb-0"
    >
      {quote ? (
        <div className="rounded-2xl border border-hairline bg-surface px-4 py-3 lg:hidden">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-sm text-muted">
              {quote.total != null ? t("Order total") : t("Subtotal")} · {itemCount}{" "}
              {itemCount === 1 ? t("item") : t("items")}
            </span>
            <span className="font-display text-2xl tabular-nums">
              {loading ? "…" : money(quote.total ?? quote.subtotal)}
            </span>
          </div>
          {quote.total == null ? (
            <p className="mt-1 text-xs text-muted">
              {t("Delivery is added when you choose a governorate.")}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="space-y-5">
        <h2 className="text-2xl">{t("Delivery details")}</h2>
        <label className="block text-sm">
          {t("Full name")}
          <input {...set("name")} required minLength={2} maxLength={120} autoComplete="name" />
        </label>
        <label className="block text-sm">
          {t("Mobile number")}
          <input
            {...set("phone")}
            required
            type="tel"
            dir="ltr"
            inputMode="tel"
            maxLength={24}
            autoComplete="tel"
            placeholder="01012345678"
          />
        </label>
        <label className="block text-sm">
          {t("Email (optional)")}
          <input
            {...set("email")}
            type="email"
            dir="ltr"
            maxLength={254}
            autoComplete="email"
            spellCheck={false}
          />
        </label>
        <label className="block text-sm">
          {t("Governorate")}
          <select {...set("governorate")} required>
            <option value="">{t("Choose…")}</option>
            {governorates.map((item) => (
              <option key={item.name} value={item.name} disabled={!item.deliverable}>
                {pick(locale, item.name, item.nameAr)}
                {item.deliverable ? "" : ` (${t("not available yet")})`}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          {t("City or area")}
          <input {...set("city")} required maxLength={120} autoComplete="address-level2" />
        </label>
        <label className="block text-sm">
          {t("Street, building, floor, apartment")}
          <textarea
            {...set("address")}
            required
            minLength={5}
            maxLength={500}
            rows={3}
            autoComplete="street-address"
          />
        </label>
        <label className="block text-sm">
          {t("Notes (optional)")}
          <textarea {...set("notes")} maxLength={1000} rows={2} />
        </label>

        <fieldset>
          <legend className="text-2xl">{t("Payment")}</legend>
          <div className="mt-3 space-y-2">
            {methods.map((method) => (
              <label
                key={method}
                className="flex items-center gap-3 rounded-lg border border-hairline bg-surface px-4 py-3"
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === method}
                  onChange={() => setPaymentMethod(method)}
                />
                <span>{t(PAYMENT_LABELS[method])}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">
            {paymentMethod === "cod"
              ? t("Pay in cash when your order arrives.")
              : t(
                  "You will see where to send the money after placing the order. We confirm it once the transfer arrives.",
                )}
          </p>
        </fieldset>
      </div>

      <div>
        <h2 className="text-2xl">{t("Your order")}</h2>
        {quoteError ? (
          <p role="alert" className="mt-4">
            {t(quoteError)}{" "}
            <button type="button" onClick={refresh} className="underline">
              {t("Try again")}
            </button>
          </p>
        ) : null}
        {quote ? (
          <>
            <div className="mt-4">
              <CartLines lines={quote.lines} />
            </div>
            {stockNotice ? (
              <p role="status" className="mt-3 rounded-lg bg-canvas px-4 py-3 text-sm">
                {t(stockNotice)}
              </p>
            ) : null}
            <div className="mt-4 flex gap-2">
              <label className="flex-1 text-sm">
                <span className="sr-only">{t("Discount code")}</span>
                <input
                  value={codeInput}
                  onChange={(event) => setCodeInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    setCouponCode(codeInput.trim().toUpperCase());
                  }}
                  name="coupon"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={40}
                  placeholder={t("Discount code…")}
                  className={`${field} mt-0`}
                />
              </label>
              <button
                type="button"
                onClick={() => setCouponCode(codeInput.trim().toUpperCase())}
                className="min-h-12 rounded-lg border border-brand px-5 text-brand text-xs font-semibold tracking-[0.14em] uppercase"
              >
                {t("Apply")}
              </button>
            </div>
            {quote.coupon ? (
              <p className="mt-2 text-sm" aria-live="polite">
                {quote.coupon.applied
                  ? t("Code {code} applied.", { code: quote.coupon.code })
                  : t(quote.coupon.message ?? "")}
              </p>
            ) : null}
            <dl className="mt-5 space-y-2">
              <div className="flex justify-between">
                <dt>{t("Subtotal")}</dt>
                <dd>{money(quote.subtotal)}</dd>
              </div>
              {quote.discountTotal > 0 ? (
                <div className="flex justify-between">
                  <dt>{t("Discount")}</dt>
                  <dd>−{money(quote.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt>{t("Delivery")}</dt>
                <dd>
                  {quote.shippingFee == null
                    ? t("Choose a governorate")
                    : quote.shippingFee === 0
                      ? t("Free")
                      : money(quote.shippingFee)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-hairline pt-3 text-xl">
                <dt>{t("Total")}</dt>
                <dd>{quote.total == null || loading ? "—" : money(quote.total)}</dd>
              </div>
            </dl>
          </>
        ) : null}
        {zoneMissing ? (
          <p className="mt-3 text-sm text-red-700">
            {t("We cannot deliver to this governorate yet.")}
          </p>
        ) : null}
        {turnstileSiteKey ? (
          <div className="mt-5">
            <Turnstile key={widget} siteKey={turnstileSiteKey} onToken={setToken} />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="mt-5 text-sm text-red-700">
            {t(error)}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={disabled}
          className="mt-5 hidden min-h-14 w-full items-center justify-center rounded-full bg-brand px-8 py-4 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 lg:flex"
        >
          {submitting ? t("Placing order…") : t("Place order")}
        </button>
      </div>

      <div className="dock fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-ivory ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))] pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-10px_24px_-16px_rgba(33,25,19,0.3)] lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-4">
          <div className="min-w-0">
            <p className="text-[0.65rem] tracking-[0.16em] text-muted uppercase">
              {quote?.total != null ? t("Total") : t("Subtotal")}
            </p>
            <p className="font-display text-xl leading-tight tabular-nums">
              {!quote || loading ? "…" : money(quote.total ?? quote.subtotal)}
            </p>
          </div>
          <button
            type="submit"
            disabled={disabled}
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand px-6 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? t("Placing order…") : t("Place order")}
          </button>
        </div>
      </div>
    </form>
  );
}
