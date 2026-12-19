import Link from "next/link";
import { Brand } from "@/components/store/brand";
import { NewsletterForm } from "@/components/store/newsletter-form";

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="text-[0.7rem] font-semibold tracking-[0.2em] text-ivory/60 uppercase">
        {title}
      </p>
      <ul className="mt-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 min-w-11 items-center text-ivory/85 transition-colors hover:text-ivory"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-brand text-ivory">
      <div className="mx-auto max-w-[1280px] ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] sm:ps-[max(2rem,env(safe-area-inset-left))] sm:pe-[max(2rem,env(safe-area-inset-right))] pt-14 pb-[calc(3.5rem+var(--dock-space))]  sm:pt-16 sm:pb-[calc(4rem+var(--dock-space))]">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl leading-none tracking-[0.18em]">
              <Brand />
            </p>
            <p className="mt-4 max-w-xs text-sm leading-6 text-ivory/70">
              Luxury extrait de parfum, where artistry meets intensity in every drop.
            </p>
            <p className="mt-4 text-xs leading-5 tracking-wide text-ivory/60">
              Cash on delivery available across Egypt.
            </p>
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
          <div>
            <p className="text-[0.7rem] font-semibold tracking-[0.2em] text-ivory/60 uppercase">
              Follow
            </p>
            <ul className="mt-2 text-sm">
              <li>
                <a
                  href="https://www.instagram.com/kuko_alma/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 min-w-11 items-center text-ivory/85 transition-colors hover:text-ivory"
                >
                  Instagram · @kuko_alma
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com/@kuko.alma"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 min-w-11 items-center text-ivory/85 transition-colors hover:text-ivory"
                >
                  TikTok · @kuko.alma
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-ivory/15 pt-8">
          <NewsletterForm />
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-ivory/15 pt-6 text-xs text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} KUKO ALMA. All rights reserved.</p>
          <p>Extrait de parfum · Egypt</p>
        </div>
      </div>
    </footer>
  );
}
