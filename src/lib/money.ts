/**
 * Money is integer piasters (EGP x 100) everywhere in DB, API and logic.
 * Formatting happens only at the display edge.
 */

export function egpToPiasters(egp: number): number {
  return Math.round(egp * 100);
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Formats piasters for display, e.g. 75000 -> "EGP 750" or "750 ج.م" in Arabic. */
export function formatEGP(piasters: number, locale: "en" | "ar" = "en"): string {
  if (!Number.isInteger(piasters)) {
    throw new RangeError("formatEGP expects integer piasters");
  }
  const negative = piasters < 0;
  const abs = Math.abs(piasters);
  const major = Math.floor(abs / 100);
  const minor = abs % 100;
  const majorText = groupThousands(String(major));
  const amount = minor === 0 ? majorText : `${majorText}.${String(minor).padStart(2, "0")}`;
  const sign = negative ? "-" : "";
  return locale === "ar" ? `${sign}${amount} ج.م` : `${sign}EGP ${amount}`;
}
