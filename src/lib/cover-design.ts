// Cover design: artwork placed on the covers, text placement and back-cover copy. Stored inside books.settings.cover.
export const ART_IDS = [
  "garland", "wreath", "daisy", "sprig", "tree", "butterfly",
  "bolt", "forked", "storm", "moon", "sun", "star", "sparkles", "constellation", "snowflake",
  "crown", "sword", "key", "quill", "heart", "flame", "eye", "compass", "mountains", "waves",
  "corner", "divider", "diamond", "ribbon", "medallion",
] as const;
export type ArtId = (typeof ART_IDS)[number];
export type CoverSide = "front" | "back";

export interface CoverItem {
  id: string;
  art: ArtId;
  side: CoverSide;
  x: number; // centre, % of cover width
  y: number; // centre, % of cover height
  size: number; // width, % of cover width
  rotation: number; // degrees
  color: string;
  opacity: number; // 0.1–1
  flip: boolean;
}

export type CoverPattern = "none" | "linen" | "stripes" | "dots" | "diamonds" | "leather";
export type CoverFrame = "none" | "single" | "double" | "ornate";
export type BackAlign = "left" | "center" | "justify";

export interface CoverDesign {
  items: CoverItem[];
  pattern: CoverPattern;
  frame: CoverFrame;
  accent: string;
  textColor: string;
  titleFont: string;
  titleSize: number; // multiplier
  titleY: number; // top of the title block, % of cover height
  titleUppercase: boolean;
  authorY: number;
  imageDim: number; // 0–0.8, darkens the front photo
  showSpine: boolean;
  back: {
    headline: string;
    quote: string;
    quoteBy: string;
    authorBio: string;
    footer: string;
    align: BackAlign;
    textSize: number; // multiplier
  };
}

export const DEFAULT_ACCENT = "#d9b25f";
export const DEFAULT_COVER: CoverDesign = {
  items: [],
  pattern: "none",
  frame: "single",
  accent: DEFAULT_ACCENT,
  textColor: "#f4ead2",
  titleFont: "var(--font-display)",
  titleSize: 1,
  titleY: 14,
  titleUppercase: false,
  authorY: 84,
  imageDim: 0,
  showSpine: true,
  back: { headline: "", quote: "", quoteBy: "", authorBio: "", footer: "", align: "left", textSize: 1 },
};

export const MAX_ITEMS = 60;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const num = (v: unknown, fallback: number, lo: number, hi: number) =>
  typeof v === "number" && Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
const isArt = (v: unknown): v is ArtId => (ART_IDS as readonly unknown[]).includes(v);
const HEX = /^#[0-9a-f]{6}$/i;

/** Keep only well-formed artwork from stored JSON, with every number inside its allowed range. */
export function cleanItems(stored: unknown): CoverItem[] {
  if (!Array.isArray(stored)) return [];
  const out: CoverItem[] = [];
  for (const raw of stored as unknown[]) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const id = r["id"];
    const art = r["art"];
    const color = r["color"];
    if (typeof id !== "string" || !isArt(art) || out.some((o) => o.id === id)) continue;
    out.push({
      id, art,
      side: r["side"] === "back" ? "back" : "front",
      x: num(r["x"], 50, 0, 100),
      y: num(r["y"], 50, 0, 100),
      size: num(r["size"], 30, 4, 160),
      rotation: num(r["rotation"], 0, -180, 180),
      color: typeof color === "string" && HEX.test(color) ? color : DEFAULT_ACCENT,
      opacity: num(r["opacity"], 1, 0.1, 1),
      flip: r["flip"] === true,
    });
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

type Placed = Omit<CoverItem, "id" | "side" | "color" | "opacity" | "flip"> & { flip?: boolean };
export interface CoverPreset { id: string; label: string; titleY: number; authorY: number; frame: CoverFrame; items: Placed[] }

/** Ready-made front-cover arrangements. */
export const COVER_PRESETS: CoverPreset[] = [
  { id: "bloom", label: "In bloom", titleY: 26, authorY: 86, frame: "single", items: [
    { art: "garland", x: 50, y: 13, size: 78, rotation: 0 },
    { art: "wreath", x: 50, y: 64, size: 40, rotation: 0 },
  ] },
  { id: "tempest", label: "Tempest", titleY: 10, authorY: 88, frame: "none", items: [
    { art: "storm", x: 50, y: 46, size: 52, rotation: 0 },
    { art: "bolt", x: 20, y: 66, size: 13, rotation: -14 },
    { art: "bolt", x: 80, y: 66, size: 13, rotation: 14, flip: true },
    { art: "forked", x: 50, y: 72, size: 18, rotation: 0 },
  ] },
  { id: "gilded", label: "Gilded corners", titleY: 22, authorY: 78, frame: "none", items: [
    { art: "corner", x: 15, y: 10, size: 22, rotation: 0 },
    { art: "corner", x: 85, y: 10, size: 22, rotation: 90 },
    { art: "corner", x: 85, y: 90, size: 22, rotation: 180 },
    { art: "corner", x: 15, y: 90, size: 22, rotation: -90 },
    { art: "divider", x: 50, y: 56, size: 56, rotation: 0 },
  ] },
  { id: "night", label: "Night sky", titleY: 12, authorY: 86, frame: "double", items: [
    { art: "moon", x: 68, y: 44, size: 26, rotation: -12 },
    { art: "sparkles", x: 28, y: 50, size: 30, rotation: 0 },
    { art: "constellation", x: 50, y: 68, size: 62, rotation: 0 },
  ] },
  { id: "royal", label: "Crown & blade", titleY: 30, authorY: 88, frame: "ornate", items: [
    { art: "crown", x: 50, y: 15, size: 34, rotation: 0 },
    { art: "sword", x: 50, y: 64, size: 10, rotation: 180 },
    { art: "medallion", x: 50, y: 64, size: 44, rotation: 0 },
  ] },
];

export function presetItems(p: CoverPreset, color: string, newId: () => string): CoverItem[] {
  return p.items.map((i) => ({ ...i, id: newId(), side: "front", color, opacity: 1, flip: i.flip ?? false }));
}
