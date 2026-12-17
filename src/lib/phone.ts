/**
 * Egyptian mobile numbers (KUKOALMA_AGENT_PLAN.md §9).
 * Accepts 01[0125]XXXXXXXX, +20/0020 forms, spaces/dashes and Arabic-Indic digits.
 * Returns the canonical +20XXXXXXXXXX form, or null when invalid.
 */
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g;
const EXTENDED_ARABIC_INDIC_DIGITS = /[\u06F0-\u06F9]/g;
const SEPARATORS = /[\s\-().]/g;

export function normalizeEgyptianPhone(raw: string): string | null {
  if (typeof raw !== "string") return null;

  const ascii = raw
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EXTENDED_ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(SEPARATORS, "");

  if (!/^[+\d]+$/.test(ascii)) return null;

  let national: string;
  if (ascii.startsWith("+20")) {
    national = ascii.slice(3);
  } else if (ascii.startsWith("0020")) {
    national = ascii.slice(4);
  } else if (ascii.startsWith("0")) {
    national = ascii.slice(1);
  } else {
    national = ascii;
  }

  // National significant number: 1[0125] followed by 8 digits.
  if (!/^1[0125]\d{8}$/.test(national)) return null;
  return `+20${national}`;
}
