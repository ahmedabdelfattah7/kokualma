"use client";

import { useT } from "@/components/store/locale";
import { SEASONS, type SeasonSuitability } from "@/lib/storefront";

export function SeasonBars({ season }: { season: SeasonSuitability }) {
  const t = useT();
  return (
    <div>
      <h2 className="font-display text-xl">{t("Season suitability")}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-2">
        {SEASONS.map(({ key, label }) => {
          const value = season[key];
          return (
            <li key={key}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-ink">{t(label)}</span>
                <span className="text-muted tabular-nums">{value}%</span>
              </div>
              <div
                className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-hairline"
                aria-hidden="true"
              >
                <div className="h-full rounded-full bg-gold" style={{ width: `${value}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
