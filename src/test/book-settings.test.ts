import { describe, expect, it } from "vitest";
import { chapterLabel, DEFAULT_SETTINGS, mergeWithDefaults, readSettings } from "@/lib/book-settings";

describe("chapter numbering", () => {
  it("formats each style", () => {
    expect(chapterLabel(3, "word")).toBe("Chapter Three");
    expect(chapterLabel(21, "word")).toBe("Chapter Twenty-One");
    expect(chapterLabel(14, "roman")).toBe("Chapter XIV");
    expect(chapterLabel(7, "numeral")).toBe("Chapter 7");
    expect(chapterLabel(7, "none")).toBe("");
  });
});

describe("settings merge", () => {
  it("keeps saved values and fills missing ones", () => {
    const s = mergeWithDefaults(DEFAULT_SETTINGS, { fontSize: 13, margins: { top: 30 }, binding: 5 });
    expect(s.fontSize).toBe(13);
    expect(s.margins.top).toBe(30);
    expect(s.margins.bottom).toBe(DEFAULT_SETTINGS.margins.bottom);
    expect(s.binding).toBe("hardcover");
  });
});

describe("cover artwork", () => {
  it("keeps valid artwork, drops unknown designs and keeps values on the cover", () => {
    const s = readSettings({ cover: { titleY: 30, items: [
      { id: "a", art: "garland", side: "back", x: 20, y: 250, size: 500, rotation: 10, color: "#ff0000", opacity: 0.5, flip: true },
      { id: "b", art: "not-a-design", x: 1, y: 1 },
      { id: "a", art: "bolt" },
      "junk",
    ] } });
    expect(s.cover.titleY).toBe(30);
    expect(s.cover.items).toEqual([
      { id: "a", art: "garland", side: "back", x: 20, y: 100, size: 160, rotation: 10, color: "#ff0000", opacity: 0.5, flip: true },
    ]);
  });
  it("starts with no artwork when nothing valid is saved", () => {
    expect(readSettings({ cover: { items: "oops" } }).cover.items).toEqual([]);
    expect(readSettings(null).cover.items).toEqual([]);
  });
});
