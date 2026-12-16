import { BOOK_FONTS, type TocSettings } from "@/lib/book-settings";
import { Pick, Range, Section, Text, Toggle } from "./controls";

const FONTS = [{ value: "'Cormorant Garamond', serif", label: "Cormorant Garamond" }, ...BOOK_FONTS.map((f) => ({ value: f.value as string, label: f.label }))];

export function TocPanel({ toc, onChange }: { toc: TocSettings; onChange: (patch: Partial<TocSettings>) => void }) {
  return (
    <Section title="Contents page">
      <Text label="Heading" value={toc.heading} onChange={(v) => onChange({ heading: v })} />
      <Pick label="Font" value={toc.fontFamily} options={FONTS} onChange={(v) => onChange({ fontFamily: v })} />
      <Range label="Size" value={toc.fontSize} min={8} max={16} step={0.5} unit=" pt" onChange={(v) => onChange({ fontSize: v })} />
      <Toggle label="Chapter numbers" checked={toc.showNumbers} onChange={(v) => onChange({ showNumbers: v })} />
      <Toggle label="Subheadings" checked={toc.showSubheadings} onChange={(v) => onChange({ showSubheadings: v })} />
      <Toggle label="Dotted leaders" checked={toc.dotLeaders} onChange={(v) => onChange({ dotLeaders: v })} />
      <Toggle label="Uppercase" checked={toc.uppercase} onChange={(v) => onChange({ uppercase: v })} />
      <p className="text-xs text-muted-foreground">The contents page is built from your chapters. Click an entry in the book to jump to that chapter.</p>
    </Section>
  );
}
