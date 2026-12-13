import { describe, expect, it } from "vitest";
import { chapterLabel, DEFAULT_SETTINGS, mergeWithDefaults } from "@/lib/book-settings";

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
