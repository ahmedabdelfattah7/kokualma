"use client";

import { useRouter } from "next/navigation";
import { quietButton } from "@/components/admin/api-form";
import { ADMIN_LANG_COOKIE, type AdminLang } from "@/lib/admin-i18n";

const LANGUAGES = [
  { lang: "en", short: "EN", name: "English" },
  { lang: "ar", short: "عربي", name: "العربية" },
] as const;

export function LangSwitch({ lang }: { lang: AdminLang }) {
  const router = useRouter();
  return (
    <div
      role="group"
      aria-label="Language / اللغة"
      dir="ltr"
      className="inline-flex items-center rounded-full border border-hairline bg-surface p-0.5"
    >
      {LANGUAGES.map((option) => (
        <button
          key={option.lang}
          type="button"
          lang={option.lang}
          aria-label={option.name}
          aria-pressed={option.lang === lang}
          className="inline-flex h-8 min-w-9 items-center justify-center rounded-full px-2.5 text-[0.6875rem] leading-none font-semibold text-muted transition-colors duration-200 hover:text-ink aria-pressed:bg-ink aria-pressed:text-ivory"
          onClick={() => {
            document.cookie = `${ADMIN_LANG_COOKIE}=${option.lang}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
        >
          {option.short}
        </button>
      ))}
    </div>
  );
}

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={quietButton} onClick={() => window.print()}>
      {label}
    </button>
  );
}
