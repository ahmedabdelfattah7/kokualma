"use client";

import { useT } from "@/components/store/locale";

/** The main "Add to cart" button. On success it fades to a gold "✓ Added" (opacity only). */
export function AddButton({
  added,
  name,
  onClick,
  className = "",
}: {
  added: boolean;
  name: string;
  onClick: () => void;
  className?: string;
}) {
  const t = useT();
  const label = (visible: boolean) =>
    `col-start-1 row-start-1 transition-[opacity,transform] duration-300 ease-out ${
      visible ? "opacity-100" : "translate-y-1 opacity-0"
    }`;
  return (
    <>
      <button
        type="button"
        aria-label={t("Add {name} to cart", { name })}
        onClick={onClick}
        className={`relative inline-flex min-h-11 items-center justify-center overflow-hidden rounded-full border border-brand bg-brand text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition-colors hover:bg-brand-hover ${className}`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 bg-gold-ink transition-opacity duration-300 ${added ? "opacity-100" : "opacity-0"}`}
        />
        <span className="relative grid place-items-center">
          <span className={label(!added)}>{t("Add to cart")}</span>
          <span className={label(added)} aria-hidden={!added}>
            ✓ {t("Added")}
          </span>
        </span>
      </button>
      <span className="sr-only" role="status">
        {added ? t("{name} added to cart", { name }) : ""}
      </span>
    </>
  );
}
