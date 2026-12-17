"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormLabels } from "@/lib/admin-i18n";

export const button =
  "rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50";
export const quietButton =
  "rounded-lg border border-hairline bg-surface px-3 py-2 text-sm disabled:opacity-50";

async function request(url: string, method: string, body?: object) {
  const response = await fetch(url, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = (await response.json().catch(() => null)) as {
    id?: string;
    error?: { code: string };
  } | null;
  return { ok: response.ok, id: result?.id, code: result?.error?.code };
}

const message = (labels: FormLabels, code?: string) =>
  (code && (labels as Record<string, string>)[code]) || labels.failed;

/** Sends a form's fields as JSON to the admin API, then refreshes the page. */
export function ApiForm({
  url,
  method = "POST",
  labels,
  submit,
  redirectTo,
  className = "space-y-3",
  children,
}: {
  url: string;
  method?: "POST" | "PUT" | "PATCH";
  labels: FormLabels;
  submit?: string;
  /** Go to `redirectTo/<new id>` after creating something. */
  redirectTo?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  return (
    <form
      className={className}
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setNote("");
        const body = Object.fromEntries(new FormData(event.currentTarget));
        const result = await request(url, method, body).catch(() => null);
        setBusy(false);
        if (!result?.ok) return setNote(message(labels, result?.code));
        setNote(labels.saved);
        if (redirectTo && result.id) router.replace(`${redirectTo}/${result.id}`);
        router.refresh();
      }}
    >
      {children}
      <button type="submit" disabled={busy} className={button}>
        {busy ? labels.saving : (submit ?? labels.save)}
      </button>
      <span role="status" className="ms-3 text-sm">
        {note}
      </span>
    </form>
  );
}

export function ActionButton({
  url,
  method = "POST",
  body,
  labels,
  confirm,
  redirectTo,
  disabled,
  className = quietButton,
  children,
}: {
  url: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: object;
  labels: FormLabels;
  confirm?: boolean;
  redirectTo?: string;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  return (
    <>
      <button
        type="button"
        disabled={busy || disabled}
        className={className}
        onClick={async () => {
          if (confirm && !window.confirm(labels.confirm)) return;
          setBusy(true);
          const result = await request(url, method, body).catch(() => null);
          setBusy(false);
          if (!result?.ok) return setNote(message(labels, result?.code));
          setNote("");
          if (redirectTo) router.replace(redirectTo);
          router.refresh();
        }}
      >
        {children}
      </button>
      {note ? (
        <span role="alert" className="text-sm text-red-700">
          {note}
        </span>
      ) : null}
    </>
  );
}
