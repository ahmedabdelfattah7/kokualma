"use client";

import { LanguageSwitch } from "@/components/store/language-switch";
import { Link, useT } from "@/components/store/locale";
import { Brand } from "@/components/store/brand";
import { CartLink } from "@/components/store/cart-link";

const NAV_LINKS = [
  { href: "/shop/men", label: "Men" },
  { href: "/shop/women", label: "Women" },
  { href: "/shop/unisex", label: "Unisex" },
  { href: "/shop", label: "Shop All" },
];

function PrimaryNav({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <nav
      aria-label={t("Primary")}
      className={`flex flex-wrap items-center gap-x-1 gap-y-0 lg:gap-x-6 text-[0.7rem] font-semibold tracking-[0.2em] text-ink uppercase ${className}`}
    >
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="nav-link inline-flex min-h-11 min-w-11 items-center justify-center px-2 transition-colors hover:text-gold-ink lg:min-h-0 lg:min-w-0 lg:px-0"
        >
          {t(link.label)}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-hairline bg-ivory">
      <div className="mx-auto max-w-[1280px] ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] sm:ps-[max(2rem,env(safe-area-inset-left))] sm:pe-[max(2rem,env(safe-area-inset-right))]">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center py-2 lg:py-5">
          <div className="col-start-1 row-start-1 justify-self-start lg:hidden">
            <LanguageSwitch />
          </div>
          <div className="col-start-1 row-start-1 hidden lg:block">
            <PrimaryNav />
          </div>
          <Link
            href="/"
            className="col-start-2 row-start-1 inline-flex min-h-11 items-center justify-self-center font-display text-[0.95rem] leading-none tracking-[0.14em] whitespace-nowrap text-ink sm:text-[1.55rem] sm:tracking-[0.24em] lg:text-[1.7rem]"
          >
            <Brand />
          </Link>
          <div className="col-start-3 row-start-1 flex items-center gap-4 justify-self-end">
            <div className="hidden lg:block">
              <LanguageSwitch />
            </div>
            <CartLink />
          </div>
        </div>
        <div className="border-t border-hairline/70 lg:hidden">
          <PrimaryNav className="justify-center" />
        </div>
      </div>
    </header>
  );
}
