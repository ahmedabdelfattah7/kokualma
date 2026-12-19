"use client";

import { Link, useT } from "@/components/store/locale";
import { Brand } from "@/components/store/brand";
import { NewsletterForm } from "@/components/store/newsletter-form";

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  const t = useT();
  return (
    <div>
      <p className="text-[0.7rem] font-semibold tracking-[0.2em] text-ivory/75 uppercase">
        {t(title)}
      </p>
      <ul className="mt-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 min-w-11 items-center text-ivory/85 transition-colors hover:text-ivory"
            >
              {t(link.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SOCIAL = [
  {
    href: "https://www.instagram.com/kuko_alma/",
    label: "Instagram @kuko_alma",
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17 7h.01" />
      </>
    ),
  },
  {
    href: "https://www.tiktok.com/@kuko.alma",
    label: "TikTok @kuko.alma",
    icon: <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.4 4.4 5 4.6" />,
  },
];

function SocialLinks() {
  return (
    <ul className="mt-5 flex justify-center gap-3 lg:justify-start">
      {SOCIAL.map((social) => (
        <li key={social.href}>
          <a
            href={social.href}
            aria-label={social.label}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex size-11 items-center justify-center rounded-full border border-ivory/30 text-ivory transition-colors hover:border-ivory hover:bg-ivory hover:text-brand"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {social.icon}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="mt-auto bg-brand text-ivory">
      <div className="mx-auto max-w-[1280px] ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] sm:ps-[max(2rem,env(safe-area-inset-left))] sm:pe-[max(2rem,env(safe-area-inset-right))] pt-12 pb-[calc(2rem+var(--dock-space))] sm:pt-16 sm:pb-[calc(4rem+var(--dock-space))]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div className="col-span-2 text-center lg:col-span-1 lg:text-start">
            <p className="font-display text-2xl leading-none tracking-[0.18em]">
              <Brand />
            </p>
            <p className="mx-auto mt-4 max-w-xs text-sm lg:mx-0 leading-6 text-ivory/70">
              {t("Luxury extrait de parfum, where artistry meets intensity in every drop.")}
            </p>
            <p className="mt-4 text-xs leading-5 tracking-wide text-ivory/75">
              {t("Cash on delivery available across Egypt.")}
            </p>
            <SocialLinks />
          </div>
          <FooterColumn
            title="Explore"
            links={[
              { href: "/shop", label: "Shop All" },
              { href: "/shop/men", label: "Men" },
              { href: "/shop/women", label: "Women" },
              { href: "/shop/unisex", label: "Unisex" },
              { href: "/about", label: "About" },
              { href: "/faq", label: "Questions" },
            ]}
          />
          <FooterColumn
            title="Help"
            links={[
              { href: "/contact", label: "Contact" },
              { href: "/shipping", label: "Shipping" },
              { href: "/returns", label: "Returns" },
              { href: "/privacy", label: "Privacy" },
              { href: "/terms", label: "Terms" },
            ]}
          />
        </div>
        <div className="mt-10 flex justify-center border-t border-ivory/15 pt-8 text-center lg:justify-start lg:text-start">
          <NewsletterForm />
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-ivory/15 pt-6 text-center text-xs text-ivory/75 sm:flex-row sm:items-center sm:justify-between sm:text-start">
          <p>
            © {new Date().getFullYear()} KUKO ALMA. {t("All rights reserved.")}
          </p>
          <p>{t("Extrait de parfum · Egypt")}</p>
        </div>
      </div>
    </footer>
  );
}
