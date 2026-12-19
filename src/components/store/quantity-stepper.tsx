"use client";

import { useT } from "@/components/store/locale";

const step =
  "flex h-11 w-11 items-center justify-center text-lg transition-opacity active:opacity-60 disabled:text-taupe disabled:active:opacity-100";

/** − / + control with 44px tap targets. Never goes outside min..max. */
export function QuantityStepper({
  value,
  min = 1,
  max,
  label,
  onChange,
}: {
  value: number;
  min?: number;
  max: number;
  label: string;
  onChange: (value: number) => void;
}) {
  const t = useT();
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-hairline bg-surface"
    >
      <button
        type="button"
        aria-label={t("Decrease {label}", { label: label.toLowerCase() })}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={step}
      >
        −
      </button>
      <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={t("Increase {label}", { label: label.toLowerCase() })}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={step}
      >
        +
      </button>
    </div>
  );
}
