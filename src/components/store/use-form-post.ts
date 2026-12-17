"use client";

import { useState } from "react";

/** Posts JSON to a public form endpoint and tracks the outcome. */
export function useFormPost(url: string) {
  const [state, setState] = useState<{ status: "idle" | "sending" | "done"; error?: string }>({
    status: "idle",
  });

  async function send(body: object) {
    setState({ status: "sending" });
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.ok) return setState({ status: "done" });
      const result = (await response.json().catch(() => null)) as {
        error?: { message: string };
      } | null;
      setState({ status: "idle", error: result?.error?.message ?? "Something went wrong." });
    } catch {
      setState({ status: "idle", error: "Check your connection and try again." });
    }
  }

  return { ...state, send };
}
