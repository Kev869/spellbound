import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Book, BookUpdate } from "@/hooks/use-book-data";
import { supabase } from "@/integrations/supabase/client";
import { BOOK_FONTS, PAPER_COLORS, PAPER_SIZES, PAPER_TYPES, type BookSettings, type ChapterNumberStyle, type HeaderContent, type PaperColorId, type PaperSizeId, type PaperTypeId } from "@/lib/book-settings";
import { Pick, Range, Section, Text, Toggle } from "./controls";

interface Props {
  book: Book;
  settings: BookSettings;
  onBook: (patch: BookUpdate) => void;
  onSettings: (patch: Partial<BookSettings>) => void;
}

const opts = <T extends string>(rec: Record<T, string | { label: string }>) =>
  (Object.keys(rec) as T[]).map((k) => { const v = rec[k]; return { value: k, label: typeof v === "string" ? v : v.label }; });
const HEADERS: { value: HeaderContent; label: string }[] = [
  { value: "none", label: "Nothing" }, { value: "title", label: "Book title" }, { value: "author", label: "Author" }, { value: "chapter", label: "Chapter title" },
];
const NUMBERS: { value: ChapterNumberStyle; label: string }[] = [
  { value: "word", label: "Chapter One" }, { value: "numeral", label: "Chapter 1" }, { value: "roman", label: "Chapter I" }, { value: "none", label: "No number" },
];

export function DesignPanel({ book, settings: s, onBook, onSettings }: Props) {
  const [busy, setBusy] = useState(false);
  const margin = (k: keyof BookSettings["margins"]) => (v: number) => onSettings({ margins: { ...s.margins, [k]: v } });

  async function upload(file: File) {
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${book.user_id}/${book.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("covers").upload(path, file);
      if (error) throw error;
      if (book.cover_image_path) await supabase.storage.from("covers").remove([book.cover_image_path]);
      onBook({ cover_image_path: path });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setBusy(false); }
  }
  async function removeImage() {
    if (book.cover_image_path) await supabase.storage.from("covers").remove([book.cover_image_path]);
    onBook({ cover_image_path: null });
  }

  return (
    <div className="space-y-5">
      <Section title="Book details">
        <Text label="Title" value={book.title} onChange={(v) => onBook({ title: v })} />
        <Text label="Subtitle" value={book.subtitle} onChange={(v) => onBook({ subtitle: v })} />
        <Text label="Author" value={book.author} onChange={(v) => onBook({ author: v })} />
        <Text label="Description" multiline value={book.description} onChange={(v) => onBook({ description: v })} />
      </Section>
      <Section title="Cover">
        <Pick label="Binding" value={s.binding} options={[{ value: "hardcover", label: "Hardcover" }, { value: "paperback", label: "Paperback" }]} onChange={(v) => onSettings({ binding: v })} />
        <label className="flex items-center justify-between text-sm text-muted-foreground">Cover colour
          <input type="color" value={book.cover_color} onChange={(e) => onBook({ cover_color: e.target.value })} className="h-8 w-14 rounded border border-input bg-transparent" />
        </label>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="secondary" disabled={busy}>
            <label className="cursor-pointer">{busy ? "Uploading…" : book.cover_image_path ? "Replace front image" : "Upload front image"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
            </label>
          </Button>
          {book.cover_image_path && <Button size="sm" variant="ghost" onClick={() => void removeImage()}>Remove</Button>}
        </div>
        <Text label="Back cover text" multiline value={book.back_cover_text} onChange={(v) => onBook({ back_cover_text: v })} />
      </Section>
      <Section title="Paper">
        <Pick<PaperSizeId> label="Size" value={s.paperSize} options={opts(PAPER_SIZES)} onChange={(v) => onSettings({ paperSize: v })} />
        <Pick<PaperColorId> label="Colour" value={s.paperColor} options={opts(PAPER_COLORS)} onChange={(v) => onSettings({ paperColor: v })} />
        <Pick<PaperTypeId> label="Type" value={s.paperType} options={opts(PAPER_TYPES)} onChange={(v) => onSettings({ paperType: v })} />
      </Section>
      <Section title="Type">
        <Pick label="Font" value={s.fontFamily} options={BOOK_FONTS.map((f) => ({ value: f.value as string, label: f.label }))} onChange={(v) => onSettings({ fontFamily: v })} />
        <Range label="Font size" value={s.fontSize} min={8} max={16} step={0.5} unit=" pt" onChange={(v) => onSettings({ fontSize: v })} />
        <Range label="Line spacing" value={s.lineHeight} min={1} max={2.2} step={0.05} unit="" onChange={(v) => onSettings({ lineHeight: v })} />
        <Range label="Paragraph spacing" value={s.paragraphSpacing} min={0} max={1.5} step={0.1} unit=" em" onChange={(v) => onSettings({ paragraphSpacing: v })} />
        <Toggle label="Indent first line" checked={s.firstLineIndent} onChange={(v) => onSettings({ firstLineIndent: v })} />
        <Pick label="Chapter numbers" value={s.chapterNumberStyle} options={NUMBERS} onChange={(v) => onSettings({ chapterNumberStyle: v })} />
      </Section>
      <Section title="Margins">
        <Range label="Top" value={s.margins.top} min={8} max={40} step={1} unit=" mm" onChange={margin("top")} />
        <Range label="Bottom" value={s.margins.bottom} min={8} max={40} step={1} unit=" mm" onChange={margin("bottom")} />
        <Range label="Inner" value={s.margins.inner} min={8} max={40} step={1} unit=" mm" onChange={margin("inner")} />
        <Range label="Outer" value={s.margins.outer} min={8} max={40} step={1} unit=" mm" onChange={margin("outer")} />
      </Section>
      <Section title="Headers & page numbers">
        <Pick label="Left page header" value={s.headerLeft} options={HEADERS} onChange={(v) => onSettings({ headerLeft: v })} />
        <Pick label="Right page header" value={s.headerRight} options={HEADERS} onChange={(v) => onSettings({ headerRight: v })} />
        <Toggle label="Show page numbers" checked={s.pageNumbers} onChange={(v) => onSettings({ pageNumbers: v })} />
        <Pick label="Page number position" value={s.pageNumberPosition} options={[{ value: "outer", label: "Outer corner" }, { value: "center", label: "Centred" }]} onChange={(v) => onSettings({ pageNumberPosition: v })} />
      </Section>
    </div>
  );
}
