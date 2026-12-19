import { El_Messiri, Fraunces, Manrope, Tajawal } from "next/font/google";

export const fontDisplay = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const fontSans = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

// Arabic pair: El Messiri (elegant, calligraphic) for headings, Tajawal for reading.
// Not preloaded, so English pages never download them.
export const fontArabic = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
  preload: false,
});

export const fontArabicDisplay = El_Messiri({
  subsets: ["arabic"],
  variable: "--font-el-messiri",
  display: "swap",
  preload: false,
});

export const fontVariables = [fontDisplay, fontSans, fontArabic, fontArabicDisplay]
  .map((font) => font.variable)
  .join(" ");
