import Link from "next/link";
import { Brand } from "@/components/store/brand";

const NAV_LINKS = [
  { href: "/shop/men", label: "Men" },
  { href: "/shop/women", label: "Women" },
  { href: "/shop/unisex", label: "Unisex" },
  { href: "/shop", label: "Shop All" },
];

function PrimaryNav({ className = "" }: { className?: string }) {
  return (
    <nav
      aria-label="Primary"
      className={`flex flex-wrap items-center gap-x-6 gap-y-1 text-[0.7rem] font-semibold tracking-[0.2em] text-ink uppercase ${className}`}
    >
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="nav-link transition-colors hover:text-gold-ink"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-hairline bg-ivory">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center py-4 lg:py-5">
          <div className="col-start-1 hidden lg:block">
            <PrimaryNav />
          </div>
          <Link
            href="/"
            className="col-start-2 justify-self-center font-display text-[0.95rem] leading-none tracking-[0.14em] whitespace-nowrap text-ink sm:text-[1.55rem] sm:tracking-[0.24em] lg:text-[1.7rem]"
          >
            <Brand />
          </Link>
          <div className="col-start-3 justify-self-end">
            <Link
              href="/cart"
              aria-label="Cart, 0 items"
              className="inline-flex items-center gap-2 text-[0.7rem] font-semibold tracking-[0.18em] text-ink uppercase transition-colors hover:text-gold-ink"
            >
              <span>Cart</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-hairline bg-surface px-1 text-[0.625rem] tracking-normal text-muted">
                0
              </span>
            </Link>
          </div>
        </div>
        <div className="border-t border-hairline/70 py-2.5 lg:hidden">
          <PrimaryNav className="justify-center gap-x-5" />
        </div>
      </div>
    </header>
  );
}
