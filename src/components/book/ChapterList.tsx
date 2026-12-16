import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Chapter } from "@/hooks/use-book-data";

interface Props {
  chapters: Chapter[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRename: (id: string, title: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onDelete: (id: string) => void;
}

export function ChapterList({ chapters, activeId, onSelect, onAdd, onRename, onMove, onDelete }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <nav aria-label="Chapters" className="w-64 shrink-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-xl">Chapters</h2>
        <Button size="sm" variant="secondary" onClick={onAdd}><Plus className="size-4" /> Add</Button>
      </div>
      <ol className="space-y-1">
        {chapters.map((c, i) => (
          <li key={c.id} className={`group rounded-md border ${c.id === activeId ? "border-primary/60 bg-accent" : "border-transparent hover:bg-secondary"}`}>
            <div className="flex items-center gap-2 px-2 py-1.5">
              <span className="w-5 shrink-0 text-right font-display text-sm text-muted-foreground">{i + 1}</span>
              {editing === c.id ? (
                <input autoFocus aria-label="Chapter title" defaultValue={c.title} className="min-w-0 flex-1 rounded bg-background px-1.5 py-0.5 text-sm"
                  onBlur={(e) => { onRename(c.id, e.target.value.trim() || "Untitled chapter"); setEditing(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditing(null); }} />
              ) : (
                <button type="button" className="min-w-0 flex-1 truncate text-left font-serif text-base" onClick={() => onSelect(c.id)}>{c.title}</button>
              )}
            </div>
            {c.id === activeId && (
              <div className="flex gap-0.5 px-2 pb-1.5 pl-9 text-muted-foreground">
                <IconBtn label="Rename chapter" onClick={() => setEditing(c.id)}><Pencil /></IconBtn>
                <IconBtn label="Move chapter up" disabled={i === 0} onClick={() => onMove(c.id, -1)}><ArrowUp /></IconBtn>
                <IconBtn label="Move chapter down" disabled={i === chapters.length - 1} onClick={() => onMove(c.id, 1)}><ArrowDown /></IconBtn>
                <IconBtn label="Delete chapter" disabled={chapters.length <= 1} onClick={() => { if (window.confirm(`Delete “${c.title}” and its text?`)) onDelete(c.id); }}><Trash2 /></IconBtn>
              </div>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="grid size-7 place-items-center rounded hover:bg-background hover:text-foreground disabled:opacity-30 [&_svg]:size-3.5">
      {children}
    </button>
  );
}
