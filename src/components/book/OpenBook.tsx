import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Chapter } from "@/hooks/use-book-data";
import { chapterLabel, PAPER_COLORS, PAPER_SIZES, ptToPx, type BookSettings, type HeaderContent, type TocSettings } from "@/lib/book-settings";
import { joinBlocks, splitBlocks } from "@/lib/manuscript";

type Page =
  | { kind: "blank" }
  | { kind: "title" }
  | { kind: "toc"; from: number; to: number; first: boolean }
  | { kind: "text"; ch: number; opener: boolean; blocks: number[] };

interface Props {
  title: string;
  subtitle: string;
  author: string;
  coverColor: string;
  settings: BookSettings;
  toc: TocSettings;
  chapters: Chapter[];
  onChapterContent: (id: string, html: string) => void;
  jump: { chapterId: string; nonce: number } | null;
  initialSpread?: number;
}

const PAGE_H = 620;

export function OpenBook({ title, subtitle, author, coverColor, settings, toc, chapters, onChapterContent, jump, initialSpread = 0 }: Props) {
  const size = PAPER_SIZES[settings.paperSize];
  const pxPerMm = PAGE_H / size.h;
  const pageW = Math.round(size.w * pxPerMm);
  const m = settings.margins;
  const contentW = pageW - (m.inner + m.outer) * pxPerMm;
  const contentH = PAGE_H - (m.top + m.bottom) * pxPerMm;
  const fontPx = ptToPx(settings.fontSize, pxPerMm);
  const paper = PAPER_COLORS[settings.paperColor];

  const blocks = useMemo(() => chapters.map((c) => {
    const b = splitBlocks(c.content);
    return b.length ? b : ["<p><br></p>"];
  }), [chapters]);

  // --- Pagination: measure every block off-screen, then fill pages greedily ---
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Page[]>([{ kind: "blank" }, { kind: "title" }]);
  const [fontsTick, setFontsTick] = useState(0);
  useEffect(() => { void document.fonts.ready.then(() => setFontsTick((t) => t + 1)); }, []);

  const tocFontPx = ptToPx(toc.fontSize, pxPerMm);
  const tocEntryH = tocFontPx * 1.5 * (toc.showSubheadings ? 1.9 : 1) + tocFontPx * 0.6;
  const tocPerPage = Math.max(1, Math.floor((contentH - tocFontPx * 5) / tocEntryH));

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    const out: Page[] = [{ kind: "title" }, { kind: "blank" }];
    const tocPages = Math.max(1, Math.ceil(chapters.length / tocPerPage));
    for (let i = 0; i < tocPages; i++) out.push({ kind: "toc", from: i * tocPerPage, to: Math.min(chapters.length, (i + 1) * tocPerPage), first: i === 0 });
    if (out.length % 2 === 1) out.push({ kind: "blank" }); // chapters open on a right-hand page
    chapters.forEach((_, ci) => {
      const opener = root.querySelector<HTMLElement>(`[data-opener="${ci}"]`);
      let used = opener?.offsetHeight ?? 0;
      let cur: Page & { kind: "text" } = { kind: "text", ch: ci, opener: true, blocks: [] };
      (blocks[ci] ?? []).forEach((_, bi) => {
        const el = root.querySelector<HTMLElement>(`[data-block="${ci}-${bi}"]`);
        const h = el?.offsetHeight ?? 0;
        if (used + h > contentH && cur.blocks.length > 0) {
          out.push(cur);
          cur = { kind: "text", ch: ci, opener: false, blocks: [] };
          used = 0;
        }
        cur.blocks.push(bi);
        used += h;
      });
      out.push(cur);
    });
    setPages(out);
  }, [blocks, chapters, contentH, tocPerPage, settings, fontsTick]);

  const chapterStart = useMemo(() => {
    const map = new Map<number, number>();
    pages.forEach((p, i) => { if (p.kind === "text" && p.opener) map.set(p.ch, i); });
    return map;
  }, [pages]);

  // --- Spreads: spread s shows pages[2s-1] (left) and pages[2s] (right) ---
  const spreadCount = Math.ceil((pages.length + 1) / 2);
  const [spread, setSpread] = useState(initialSpread);
  const handledJump = useRef(0);
  const [turn, setTurn] = useState<{ dir: "next" | "prev"; to: number } | null>(null);
  const goTo = useCallback((to: number) => {
    const t = Math.max(0, Math.min(spreadCount - 1, to));
    if (t === spread || turn) return;
    setTurn({ dir: t > spread ? "next" : "prev", to: t });
  }, [spread, spreadCount, turn]);
  const goToPage = useCallback((pageIndex: number) => goTo(Math.floor((pageIndex + 1) / 2)), [goTo]);

  useEffect(() => { if (pages.length > 2 && spread > spreadCount - 1) setSpread(Math.max(0, spreadCount - 1)); }, [spread, spreadCount, pages.length]);

  useEffect(() => {
    if (!jump || handledJump.current === jump.nonce) return;
    const ci = chapters.findIndex((c) => c.id === jump.chapterId);
    const p = chapterStart.get(ci);
    if (p === undefined) return;
    handledJump.current = jump.nonce;
    setSpread(Math.floor((p + 1) / 2));
  }, [jump, chapters, chapterStart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.isContentEditable || t?.tagName === "INPUT" || t?.tagName === "TEXTAREA" || t?.tagName === "SELECT") return;
      if (e.key === "ArrowRight") goTo(spread + 1);
      if (e.key === "ArrowLeft") goTo(spread - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, spread]);

  const commit = (ci: number, bi: number, html: string) => {
    const ch = chapters[ci];
    const list = blocks[ci];
    if (!ch || !list) return;
    if (list[bi] === html) return;
    const next = [...list];
    next[bi] = html;
    const joined = joinBlocks(next.filter((b) => b.replace(/<[^>]+>/g, "").trim() !== "" || /<(img|hr)/.test(b)));
    if (joined !== ch.content) onChapterContent(ch.id, joined);
  };

  const textStyle: CSSProperties = {
    fontFamily: settings.fontFamily, fontSize: fontPx, lineHeight: settings.lineHeight, color: paper.ink,
  };

  const headerText = (h: HeaderContent, ci: number) =>
    h === "title" ? title : h === "author" ? author : h === "chapter" ? (chapters[ci]?.title ?? "") : "";

  function renderPage(index: number, side: "left" | "right", editable: boolean): ReactNode {
    const p = pages[index];
    const padL = (side === "left" ? m.outer : m.inner) * pxPerMm;
    const padR = (side === "left" ? m.inner : m.outer) * pxPerMm;
    const base: CSSProperties = { width: pageW, height: PAGE_H, backgroundColor: paper.color };
    const gutter = side === "left"
      ? "linear-gradient(270deg, rgba(0,0,0,.18), rgba(0,0,0,.04) 6%, transparent 14%)"
      : "linear-gradient(90deg, rgba(0,0,0,.18), rgba(0,0,0,.04) 6%, transparent 14%)";
    const cls = `book-page ${settings.paperType === "textured" ? "paper-textured" : settings.paperType === "silk" ? "paper-silk" : ""}`;
    const frame = (children: ReactNode, footer = true, header: ReactNode = null) => (
      <div className={cls} style={base}>
        <div className="pointer-events-none absolute inset-0 z-10" style={{ background: gutter }} />
        {header && (
          <div className="absolute inset-x-0 flex text-[0.75em] uppercase tracking-[0.15em] opacity-60" style={{ ...textStyle, fontSize: fontPx * 0.75, top: m.top * pxPerMm * 0.4, paddingLeft: padL, paddingRight: padR, justifyContent: side === "left" ? "flex-start" : "flex-end" }}>{header}</div>
        )}
        <div className="absolute" style={{ left: padL, right: padR, top: m.top * pxPerMm, height: contentH }}>{children}</div>
        {footer && settings.pageNumbers && p && p.kind === "text" && (
          <div className="absolute inset-x-0 flex opacity-70" style={{ ...textStyle, fontSize: fontPx * 0.85, bottom: m.bottom * pxPerMm * 0.4, paddingLeft: padL, paddingRight: padR, justifyContent: settings.pageNumberPosition === "center" ? "center" : side === "left" ? "flex-start" : "flex-end" }}>{index + 1}</div>
        )}
      </div>
    );
    if (!p || p.kind === "blank") return frame(null, false);
    if (p.kind === "title") return frame(
      <div className="flex h-full flex-col items-center justify-center text-center" style={{ ...textStyle }}>
        <div className="font-display" style={{ fontSize: fontPx * 2.6, lineHeight: 1.1 }}>{title}</div>
        {subtitle && <div className="mt-3 italic" style={{ fontSize: fontPx * 1.2 }}>{subtitle}</div>}
        <div className="mt-16 uppercase tracking-[0.25em]" style={{ fontSize: fontPx * 0.9 }}>{author}</div>
      </div>, false);
    if (p.kind === "toc") return frame(
      <div style={{ fontFamily: toc.fontFamily, fontSize: tocFontPx, color: paper.ink }}>
        {p.first && <div className="mb-[2em] text-center tracking-[0.2em]" style={{ fontSize: tocFontPx * 1.8, textTransform: toc.uppercase ? "uppercase" : "none" }}>{toc.heading}</div>}
        {chapters.slice(p.from, p.to).map((c, k) => {
          const ci = p.from + k;
          const start = chapterStart.get(ci);
          return (
            <button key={c.id} type="button" onClick={() => start !== undefined && goToPage(start)}
              className="block w-full text-left hover:opacity-70" style={{ marginBottom: tocFontPx * 0.6, lineHeight: 1.5 }}>
              <span className="flex items-baseline gap-2" style={{ textTransform: toc.uppercase ? "uppercase" : "none" }}>
                {toc.showNumbers && <span className="opacity-70">{ci + 1}.</span>}
                <span>{c.title}</span>
                <span className="flex-1" style={toc.dotLeaders ? { borderBottom: `1px dotted ${paper.ink}`, opacity: 0.5, transform: "translateY(-0.25em)" } : {}} />
                <span>{start !== undefined ? start + 1 : ""}</span>
              </span>
              {toc.showSubheadings && c.subheading && <span className="block italic opacity-70" style={{ paddingLeft: toc.showNumbers ? "1.6em" : 0, fontSize: tocFontPx * 0.85 }}>{c.subheading}</span>}
            </button>
          );
        })}
      </div>, false);
    // text page
    const ch = chapters[p.ch];
    const header = !p.opener && (side === "left" ? settings.headerLeft : settings.headerRight) !== "none"
      ? headerText(side === "left" ? settings.headerLeft : settings.headerRight, p.ch) : null;
    return frame(
      <div className="flow" style={textStyle}>
        {p.opener && ch && <Opener index={p.ch} chapter={ch} settings={settings} fontPx={fontPx} contentH={contentH} />}
        {p.blocks.map((bi) => (
          <Block key={`${ch?.id}-${bi}-${blocks[p.ch]?.[bi]?.length}`} html={blocks[p.ch]?.[bi] ?? ""} editable={editable}
            spacing={settings.paragraphSpacing} indent={settings.firstLineIndent}
            onCommit={(html) => commit(p.ch, bi, html)} />
        ))}
      </div>, true, header);
  }

  const left = (s: number) => 2 * s - 1;
  const right = (s: number) => 2 * s;
  const cur = spread;
  const baseLeft = turn?.dir === "prev" ? left(turn.to) : left(cur);
  const baseRight = turn?.dir === "next" ? right(turn.to) : right(cur);
  const hard = settings.binding === "hardcover";

  return (
    <div className="flex flex-col items-center gap-6">
      {/* off-screen measurer, same width and type as the page text */}
      <div ref={measureRef} aria-hidden className="book-page pointer-events-none invisible" style={{ width: contentW, position: "fixed", left: -9999, top: 0, overflow: "visible" }}>
        <div className="flow" style={textStyle}>
          {chapters.map((c, ci) => (
            <div key={c.id}>
              <div data-opener={ci}><Opener index={ci} chapter={c} settings={settings} fontPx={fontPx} contentH={contentH} /></div>
              {(blocks[ci] ?? []).map((b, bi) => (
                <div key={bi} data-block={`${ci}-${bi}`} style={{ paddingBottom: `${settings.paragraphSpacing}em`, textIndent: settings.firstLineIndent ? "1.5em" : 0 }} dangerouslySetInnerHTML={{ __html: b }} />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-4" style={{ perspective: 2400, maxWidth: "100%" }}>
        <div className="relative mx-auto flex shadow-book" style={{
          padding: hard ? 10 : 2, backgroundColor: hard ? coverColor : paper.color,
          borderRadius: hard ? 8 : 3,
          boxShadow: hard ? undefined : "0 2px 0 rgba(0,0,0,.08), 0 4px 0 rgba(0,0,0,.06)",
        }}>
          <div className="relative flex">
            {renderPage(baseLeft, "left", !turn)}
            {renderPage(baseRight, "right", !turn)}
            {turn && (
              <div className={`leaf ${turn.dir}`} style={{ width: pageW, left: turn.dir === "next" ? pageW : 0 }}
                onAnimationEnd={() => { setSpread(turn.to); setTurn(null); }}>
                <div className="face front">{renderPage(turn.dir === "next" ? right(cur) : left(cur), turn.dir === "next" ? "right" : "left", false)}</div>
                <div className="face back">{renderPage(turn.dir === "next" ? left(turn.to) : right(turn.to), turn.dir === "next" ? "left" : "right", false)}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="secondary" size="icon" aria-label="Previous page" onClick={() => goTo(spread - 1)} disabled={spread === 0}><ChevronLeft /></Button>
        <input type="range" aria-label="Page" min={0} max={Math.max(0, spreadCount - 1)} value={spread} onChange={(e) => goTo(Number(e.target.value))} className="w-64 accent-[var(--primary)]" />
        <Button variant="secondary" size="icon" aria-label="Next page" onClick={() => goTo(spread + 1)} disabled={spread >= spreadCount - 1}><ChevronRight /></Button>
        <span className="w-28 text-sm text-muted-foreground">Pages {Math.max(1, left(spread) + 1)}–{Math.min(pages.length, right(spread) + 1)} of {pages.length}</span>
      </div>
      <p className="text-xs text-muted-foreground">Click any paragraph on the page to edit it. Use ← → keys to turn pages.</p>
    </div>
  );
}

function Opener({ index, chapter, settings, fontPx, contentH }: { index: number; chapter: Chapter; settings: BookSettings; fontPx: number; contentH: number }) {
  const label = chapterLabel(index + 1, settings.chapterNumberStyle);
  return (
    <div className="text-center" style={{ paddingTop: contentH * 0.18, paddingBottom: fontPx * 2.5 }}>
      {label && <div className="uppercase tracking-[0.3em] opacity-60" style={{ fontSize: fontPx * 0.8, marginBottom: fontPx }}>{label}</div>}
      <div className="font-display" style={{ fontSize: fontPx * 2, lineHeight: 1.15 }}>{chapter.title}</div>
      {chapter.subheading && <div className="italic opacity-75" style={{ fontSize: fontPx * 1.05, marginTop: fontPx * 0.6 }}>{chapter.subheading}</div>}
    </div>
  );
}

function Block({ html, editable, spacing, indent, onCommit }: { html: string; editable: boolean; spacing: number; indent: boolean; onCommit: (html: string) => void }) {
  return (
    <div contentEditable={editable} suppressContentEditableWarning spellCheck
      style={{ paddingBottom: `${spacing}em`, textIndent: indent ? "1.5em" : 0 }}
      onBlur={(e) => onCommit(e.currentTarget.innerHTML)}
      dangerouslySetInnerHTML={{ __html: html }} />
  );
}
