// Book design settings: types, defaults and pure helpers shared by every editing mode.
import { cleanItems, DEFAULT_COVER, type CoverDesign } from "./cover-design";

export type PaperSizeId = "pocket" | "a5" | "trade" | "royal" | "a4" | "letter";
export const PAPER_SIZES: Record<PaperSizeId, { label: string; w: number; h: number }> = {
  pocket: { label: "Pocket (108 × 175 mm)", w: 108, h: 175 },
  a5: { label: "A5 (148 × 210 mm)", w: 148, h: 210 },
  trade: { label: "US Trade 6 × 9 in", w: 152, h: 229 },
  royal: { label: "Royal (156 × 234 mm)", w: 156, h: 234 },
  a4: { label: "A4 (210 × 297 mm)", w: 210, h: 297 },
  letter: { label: "US Letter 8.5 × 11 in", w: 216, h: 279 },
};

export type PaperColorId = "white" | "cream" | "ivory" | "aged";
export const PAPER_COLORS: Record<PaperColorId, { label: string; color: string; ink: string }> = {
  white: { label: "Bright white", color: "#fbfbf8", ink: "#1c1a17" },
  cream: { label: "Cream", color: "#f5eedc", ink: "#2a231a" },
  ivory: { label: "Ivory", color: "#f8f3e6", ink: "#231e17" },
  aged: { label: "Aged parchment", color: "#ead9b6", ink: "#3a2c1b" },
};

export type PaperTypeId = "matte" | "silk" | "textured";
export const PAPER_TYPES: Record<PaperTypeId, string> = {
  matte: "Uncoated matte",
  silk: "Silk / satin",
  textured: "Textured laid",
};

export const BOOK_FONTS = [
  { label: "EB Garamond", value: "'EB Garamond', serif" },
  { label: "Libre Baskerville", value: "'Libre Baskerville', serif" },
  { label: "Crimson Pro", value: "'Crimson Pro', serif" },
  { label: "Lora", value: "'Lora', serif" },
  { label: "Merriweather", value: "'Merriweather', serif" },
  { label: "Playfair Display", value: "'Playfair Display', serif" },
  { label: "Inter (sans)", value: "'Inter', sans-serif" },
] as const;

export type ChapterNumberStyle = "word" | "numeral" | "roman" | "none";
export type HeaderContent = "none" | "title" | "author" | "chapter";

export interface BookSettings {
  paperSize: PaperSizeId;
  paperColor: PaperColorId;
  paperType: PaperTypeId;
  fontFamily: string;
  fontSize: number; // pt
  lineHeight: number;
  paragraphSpacing: number; // em
  firstLineIndent: boolean;
  margins: { top: number; bottom: number; inner: number; outer: number }; // mm
  binding: "hardcover" | "paperback";
  chapterNumberStyle: ChapterNumberStyle;
  headerLeft: HeaderContent;
  headerRight: HeaderContent;
  pageNumbers: boolean;
  pageNumberPosition: "center" | "outer";
  cover: CoverDesign;
}

export const DEFAULT_SETTINGS: BookSettings = {
  paperSize: "trade",
  paperColor: "cream",
  paperType: "matte",
  fontFamily: "'EB Garamond', serif",
  fontSize: 11,
  lineHeight: 1.45,
  paragraphSpacing: 0.4,
  firstLineIndent: true,
  margins: { top: 18, bottom: 20, inner: 20, outer: 16 },
  binding: "hardcover",
  chapterNumberStyle: "word",
  headerLeft: "author",
  headerRight: "chapter",
  pageNumbers: true,
  pageNumberPosition: "outer",
  cover: DEFAULT_COVER,
};

export interface TocSettings {
  heading: string;
  showNumbers: boolean;
  showSubheadings: boolean;
  dotLeaders: boolean;
  fontFamily: string;
  uppercase: boolean;
  fontSize: number; // pt
}

export const DEFAULT_TOC: TocSettings = {
  heading: "Contents",
  showNumbers: true,
  showSubheadings: true,
  dotLeaders: true,
  fontFamily: "'Cormorant Garamond', serif",
  uppercase: false,
  fontSize: 11,
};

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Merge stored JSON over defaults, ignoring keys of the wrong type. */
export function mergeWithDefaults<T extends object>(defaults: T, stored: unknown): T {
  if (!isObj(stored)) return structuredClone(defaults);
  const out = structuredClone(defaults) as Record<string, unknown>;
  for (const [k, def] of Object.entries(defaults)) {
    const v = stored[k];
    if (v === undefined) continue;
    if (Array.isArray(def)) { if (Array.isArray(v)) out[k] = v; }
    else if (isObj(def)) out[k] = mergeWithDefaults(def, v);
    else if (typeof v === typeof def) out[k] = v;
  }
  return out as T;
}

/** A book's saved design, completed with defaults and with cover artwork validated. */
export function readSettings(stored: unknown): BookSettings {
  const s = mergeWithDefaults(DEFAULT_SETTINGS, stored);
  s.cover.items = cleanItems(s.cover.items);
  return s;
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

export function numberToWords(n: number): string {
  if (n < 20) return ONES[n] ?? String(n);
  if (n < 100) {
    const t = TENS[Math.floor(n / 10)] ?? "";
    const o = ONES[n % 10] ?? "";
    return o ? `${t}-${o}` : t;
  }
  return String(n);
}

export function toRoman(n: number): string {
  const map: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let r = "";
  let x = n;
  for (const [v, s] of map) while (x >= v) { r += s; x -= v; }
  return r;
}

/** Label shown above a chapter title, e.g. "Chapter Three". Empty for style "none". */
export function chapterLabel(n: number, style: ChapterNumberStyle): string {
  switch (style) {
    case "word": return `Chapter ${numberToWords(n)}`;
    case "numeral": return `Chapter ${n}`;
    case "roman": return `Chapter ${toRoman(n)}`;
    case "none": return "";
  }
}

/** Points to on-screen pixels for a page drawn at `pxPerMm`. */
export const ptToPx = (pt: number, pxPerMm: number) => pt * 0.3528 * pxPerMm;
