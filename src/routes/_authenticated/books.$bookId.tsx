import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AppHeader } from "@/components/AppHeader";
import { BookCover } from "@/components/book/BookCover";
import { ChapterList } from "@/components/book/ChapterList";
import { DesignPanel } from "@/components/book/DesignPanel";
import { OpenBook } from "@/components/book/OpenBook";
import { RichEditor } from "@/components/book/RichEditor";
import { TocPanel } from "@/components/book/TocPanel";
import { bookQuery, profileQuery, useAutosave, type Book, type BookUpdate, type Chapter, type ChapterUpdate, type SaveState } from "@/hooks/use-book-data";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { DEFAULT_SETTINGS, DEFAULT_TOC, mergeWithDefaults, PAPER_SIZES, type BookSettings, type TocSettings } from "@/lib/book-settings";
import { wordCount } from "@/lib/manuscript";

const TABS = [["write", "Write"], ["book", "Open book"], ["design", "Design"], ["contents", "Contents"]] as const;
type Tab = (typeof TABS)[number][0];
const isTab = (v: unknown): v is Tab => TABS.some(([t]) => t === v);

export const Route = createFileRoute("/_authenticated/books/$bookId")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => {
    const t = s["tab"];
    return isTab(t) ? { tab: t } : {};
  },
  head: () => ({ meta: [{ title: "Writing — SpellBound" }, { name: "description", content: "Write and design your book." }, { property: "og:title", content: "Writing — SpellBound" }, { property: "og:description", content: "Write and design your book." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  loader: async ({ context, params }) => {
    const [data] = await Promise.all([
      context.queryClient.ensureQueryData(bookQuery(params.bookId)),
      context.queryClient.ensureQueryData(profileQuery),
    ]);
    if (!data.book) throw notFound();
  },
  errorComponent: ({ error }: ErrorComponentProps) => <Message title="This book didn't open" body={error instanceof Error ? error.message : "Please try again."} />,
  notFoundComponent: () => <Message title="Book not found" body="It may have been deleted, or it belongs to another account." />,
  component: Workspace,
});

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="min-h-screen"><AppHeader />
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="font-display text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">{body}</p>
        <Link to="/shelf" className="mt-6 inline-block text-primary underline">Back to the bookshelf</Link>
      </div>
    </div>
  );
}

const SAVE_LABEL: Record<SaveState, string> = { saved: "All changes saved", saving: "Saving…", unsaved: "Unsaved changes…", error: "Couldn't save — will retry on next change" };

function Workspace() {
  const { bookId } = Route.useParams();
  const search = Route.useSearch();
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(bookQuery(bookId));
  const { data: me } = useSuspenseQuery(profileQuery);
  const book = data.book as Book;
  const chapters = data.chapters;

  const prefs = (me.profile?.preferences ?? {}) as Record<string, unknown>;
  const tab: Tab = search.tab ?? (isTab(prefs["defaultMode"]) ? prefs["defaultMode"] : "write");

  const settings = useMemo(() => mergeWithDefaults(DEFAULT_SETTINGS, book.settings), [book.settings]);
  const toc = useMemo(() => mergeWithDefaults(DEFAULT_TOC, book.toc_settings), [book.toc_settings]);

  const [activeId, setActiveId] = useState<string | null>(chapters[0]?.id ?? null);
  const active = chapters.find((c) => c.id === activeId) ?? chapters[0];
  const [jump, setJump] = useState<{ chapterId: string; nonce: number } | null>(null);
  const [designView, setDesignView] = useState<"pages" | "cover">("pages");

  const { queue, state } = useAutosave(async (key, patch) => {
    if (key === "book") {
      const { error } = await supabase.from("books").update(patch as BookUpdate).eq("id", bookId);
      if (error) throw error;
      void qc.invalidateQueries({ queryKey: ["books"] });
    } else {
      const { error } = await supabase.from("chapters").update(patch as ChapterUpdate).eq("id", key);
      if (error) throw error;
    }
  });

  // Drop the cached copy on leaving so reopening the book loads the saved version.
  useEffect(() => () => { setTimeout(() => qc.removeQueries({ queryKey: ["book", bookId] }), 0); }, [qc, bookId]);

  type Data = { book: Book | null; chapters: Chapter[] };
  const setData = useCallback((fn: (d: Data) => Data) => {
    qc.setQueryData<Data>(bookQuery(bookId).queryKey, (d) => (d ? fn(d) : d));
  }, [qc, bookId]);

  const patchBook = useCallback((patch: BookUpdate) => {
    setData((d) => ({ ...d, book: d.book ? ({ ...d.book, ...patch } as Book) : d.book }));
    queue("book", patch);
  }, [queue, setData]);
  const patchSettings = (patch: Partial<BookSettings>) => patchBook({ settings: { ...settings, ...patch } as unknown as NonNullable<Json> });
  const patchToc = (patch: Partial<TocSettings>) => patchBook({ toc_settings: { ...toc, ...patch } as unknown as NonNullable<Json> });

  const patchChapter = useCallback((id: string, patch: ChapterUpdate) => {
    setData((d) => ({ ...d, chapters: d.chapters.map((c) => (c.id === id ? ({ ...c, ...patch } as Chapter) : c)) }));
    queue(id, patch);
  }, [queue, setData]);

  async function addChapter() {
    const position = chapters.reduce((mx, c) => Math.max(mx, c.position), -1) + 1;
    const { data: row, error } = await supabase.from("chapters").insert({ book_id: bookId, position, title: "Untitled chapter" }).select("*").single();
    if (error) { toast.error(error.message); return; }
    setData((d) => ({ ...d, chapters: [...d.chapters, row] }));
    setActiveId(row.id);
    setJump({ chapterId: row.id, nonce: Date.now() });
  }
  async function deleteChapter(id: string) {
    const { error } = await supabase.from("chapters").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setData((d) => ({ ...d, chapters: d.chapters.filter((c) => c.id !== id) }));
    if (activeId === id) setActiveId(chapters.find((c) => c.id !== id)?.id ?? null);
  }
  function moveChapter(id: string, dir: -1 | 1) {
    const i = chapters.findIndex((c) => c.id === id);
    const j = i + dir;
    const a = chapters[i];
    const b = chapters[j];
    if (!a || !b) return;
    const next = [...chapters];
    next[i] = b; next[j] = a;
    const renumbered = next.map((c, k) => ({ ...c, position: k }));
    setData((d) => ({ ...d, chapters: renumbered }));
    renumbered.forEach((c, k) => { if (chapters[k]?.id !== c.id || chapters[k]?.position !== k) queue(c.id, { position: k }); });
  }
  function selectChapter(id: string) {
    setActiveId(id);
    setJump({ chapterId: id, nonce: Date.now() });
  }

  const totalWords = useMemo(() => chapters.reduce((n, c) => n + wordCount(c.content), 0), [chapters]);

  const openBook = (initialSpread = 0) => (
    <OpenBook title={book.title} subtitle={book.subtitle} author={book.author} coverColor={book.cover_color}
      settings={settings} toc={toc} chapters={chapters} jump={jump} initialSpread={initialSpread}
      onChapterContent={(id, html) => patchChapter(id, { content: html })} />
  );
  const list = (
    <ChapterList chapters={chapters} activeId={active?.id ?? null} onSelect={selectChapter} onAdd={() => void addChapter()}
      onRename={(id, title) => patchChapter(id, { title })} onMove={moveChapter} onDelete={(id) => void deleteChapter(id)} />
  );
  const size = PAPER_SIZES[settings.paperSize];

  return (
    <div className="min-h-screen">
      <AppHeader>
        <span className="hidden truncate font-display text-lg md:block">{book.title}</span>
        <nav aria-label="Book sections" className="mx-auto flex gap-1 rounded-full border border-border bg-card p-1">
          {TABS.map(([t, label]) => (
            <Link key={t} to="/books/$bookId" params={{ bookId }} search={{ tab: t }} replace
              className={`rounded-full px-3 py-1 text-sm ${tab === t ? "bg-gold-gradient text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{label}</Link>
          ))}
        </nav>
        <span role="status" className={`hidden text-xs lg:block ${state === "error" ? "text-destructive" : "text-muted-foreground"}`}>{SAVE_LABEL[state]}</span>
      </AppHeader>

      <main className="mx-auto max-w-[1600px] px-4 py-8">
        {tab === "write" && active && (
          <div className="flex gap-8">
            {list}
            <div className="mx-auto min-w-0 max-w-3xl flex-1 rounded-lg bg-card/60 px-10 py-10">
              <p className="mb-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">Chapter {chapters.indexOf(active) + 1} · {wordCount(active.content)} words · {totalWords} in book</p>
              <input aria-label="Chapter title" value={active.title} onChange={(e) => patchChapter(active.id, { title: e.target.value })}
                className="w-full bg-transparent font-display text-5xl outline-hidden placeholder:opacity-40" placeholder="Chapter title" />
              <input aria-label="Chapter subheading" value={active.subheading} onChange={(e) => patchChapter(active.id, { subheading: e.target.value })}
                className="mb-8 mt-2 w-full bg-transparent font-serif text-xl italic text-muted-foreground outline-hidden placeholder:opacity-40" placeholder="Subheading (optional)" />
              <RichEditor docId={active.id} content={active.content} fontFamily={settings.fontFamily} onChange={(id, html) => patchChapter(id, { content: html })} />
            </div>
          </div>
        )}
        {tab === "book" && <div className="flex gap-8">{list}<div className="min-w-0 flex-1">{openBook()}</div></div>}
        {tab === "contents" && (
          <div className="flex gap-8">
            <div className="w-72 shrink-0"><TocPanel toc={toc} onChange={patchToc} /></div>
            <div className="min-w-0 flex-1">{openBook(1)}</div>
          </div>
        )}
        {tab === "design" && (
          <div className="flex gap-8">
            <div className="w-80 shrink-0"><DesignPanel book={book} settings={settings} onBook={patchBook} onSettings={patchSettings} /></div>
            <div className="sticky top-20 min-w-0 flex-1 self-start">
              <div className="mb-6 flex justify-center gap-1">
                {(["pages", "cover"] as const).map((v) => (
                  <button key={v} type="button" onClick={() => setDesignView(v)} aria-pressed={designView === v}
                    className={`rounded-full px-3 py-1 text-sm ${designView === v ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>{v === "pages" ? "Inside pages" : "Covers"}</button>
                ))}
              </div>
              {designView === "pages" ? openBook(2) : (
                <div className="flex flex-wrap items-start justify-center gap-10">
                  <figure className="text-center">
                    <div className={`relative overflow-hidden shadow-book ${settings.binding === "hardcover" ? "rounded-l-md rounded-r-sm" : "rounded-l-sm"}`} style={{ width: 340, aspectRatio: `${size.w} / ${size.h}`, backgroundColor: book.cover_color }}>
                      {settings.binding === "hardcover" && <div className="absolute inset-2 rounded-sm border border-gold/40" />}
                      <p className="relative whitespace-pre-wrap p-10 font-serif text-sm leading-relaxed" style={{ color: "#f4ead2" }}>{book.back_cover_text || book.description}</p>
                    </div>
                    <figcaption className="mt-3 text-sm text-muted-foreground">Back cover</figcaption>
                  </figure>
                  <figure className="text-center">
                    <div style={{ width: 340, aspectRatio: `${size.w} / ${size.h}` }}>
                      <BookCover title={book.title} subtitle={book.subtitle} author={book.author} color={book.cover_color} imagePath={book.cover_image_path} binding={settings.binding} className="h-full w-full text-2xl" />
                    </div>
                    <figcaption className="mt-3 text-sm text-muted-foreground">Front cover · {settings.binding}</figcaption>
                  </figure>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
