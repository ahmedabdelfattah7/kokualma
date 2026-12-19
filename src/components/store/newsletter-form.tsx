"use client";

import { useT } from "@/components/store/locale";
import { useState } from "react";
import { Turnstile } from "@/components/store/turnstile";
import { useFormPost } from "@/components/store/use-form-post";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function NewsletterForm() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const { status, error, send } = useFormPost("/api/newsletter");

  if (status === "done") return <p className="text-sm">{t("Thank you, you are on the list.")}</p>;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send({ email, consent: true, ...(token ? { turnstileToken: token } : {}) });
      }}
      className="w-full max-w-md"
    >
      <label htmlFor="newsletter-email" className="font-display text-xl">
        {t("Join our newsletter")}
      </label>
      <p className="mt-1 text-xs text-ivory/75">
        {t("By joining you agree to receive our emails.")}
      </p>
      <div className="mt-3 flex gap-2">
        <input
          id="newsletter-email"
          type="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("Your email")}
          className="min-w-0 flex-1 min-h-11 rounded-full border border-ivory/30 bg-transparent px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="min-h-11 rounded-full bg-ivory px-5 text-xs font-semibold tracking-[0.14em] text-ink uppercase"
        >
          {t("Join")}
        </button>
      </div>
      {siteKey && email ? <Turnstile siteKey={siteKey} onToken={setToken} /> : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm">
          {t(error)}
        </p>
      ) : null}
    </form>
  );
}
