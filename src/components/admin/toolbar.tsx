"use client";

import { useRouter } from "next/navigation";
import { quietButton } from "@/components/admin/api-form";
import { ADMIN_LANG_COOKIE, type AdminLang } from "@/lib/admin-i18n";

export function LangSwitch({ lang }: { lang: AdminLang }) {
  const router = useRouter();
  const next = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      lang={next}
      className={quietButton}
      onClick={() => {
        document.cookie = `${ADMIN_LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
}

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={quietButton} onClick={() => window.print()}>
      {label}
    </button>
  );
}
