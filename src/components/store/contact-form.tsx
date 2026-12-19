"use client";

import { useT } from "@/components/store/locale";
import { useState } from "react";
import { Turnstile } from "@/components/store/turnstile";
import { useFormPost } from "@/components/store/use-form-post";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const field = "mt-1.5 w-full rounded-lg border border-hairline bg-surface px-3.5 py-3";

export function ContactForm() {
  const t = useT();
  const [values, setValues] = useState({ name: "", contact: "", message: "" });
  const [token, setToken] = useState("");
  const { status, error, send } = useFormPost("/api/contact");
  const set = (key: keyof typeof values) => ({
    value: values[key],
    required: true,
    className: field,
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [key]: event.target.value })),
  });

  if (status === "done") return <p>{t("Thank you. We will get back to you.")}</p>;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send({ ...values, ...(token ? { turnstileToken: token } : {}) });
      }}
      className="space-y-4"
    >
      <label className="block text-sm">
        {t("Name")}
        <input {...set("name")} minLength={2} maxLength={120} autoComplete="name" />
      </label>
      <label className="block text-sm">
        {t("Mobile number or email")}
        <input {...set("contact")} minLength={5} maxLength={254} />
      </label>
      <label className="block text-sm">
        {t("Message")}
        <textarea {...set("message")} minLength={10} maxLength={2000} rows={5} />
      </label>
      {siteKey ? <Turnstile siteKey={siteKey} onToken={setToken} /> : null}
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {t(error)}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={status === "sending"}
        className="min-h-12 rounded-full bg-brand px-8 py-3 text-xs font-semibold tracking-[0.16em] text-ivory uppercase"
      >
        {t("Send message")}
      </button>
    </form>
  );
}
