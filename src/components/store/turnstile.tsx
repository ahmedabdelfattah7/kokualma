"use client";

import { useLocale } from "@/components/store/locale";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Change `key` to get a fresh widget; tokens are single-use. */
export function Turnstile({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const language = useLocale();

  useEffect(() => {
    let id: string | undefined;
    const render = () => {
      if (ref.current && window.turnstile && id === undefined) {
        id = window.turnstile.render(ref.current, {
          sitekey: siteKey,
          language,
          callback: onToken,
          "expired-callback": () => onToken(""),
        });
      }
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    render();
    return () => {
      script.removeEventListener("load", render);
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken, language]);

  return <div ref={ref} />;
}
