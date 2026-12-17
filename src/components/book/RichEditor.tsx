import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { Bold, Heading2, Heading3, Italic, List, ListOrdered, Pilcrow, Quote, Redo2, Underline, Undo2 } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { BOOK_FONTS } from "@/lib/book-settings";

interface Props {
  /** Identifies the document; when it changes the editor loads the new content. */
  docId: string;
  content: string;
  onChange: (docId: string, html: string) => void;
  fontFamily: string;
}

const SIZES = ["14px", "16px", "18px", "20px", "24px", "28px"];

export function RichEditor({ docId, content, onChange, fontFamily }: Props) {
  const latest = useRef({ docId, onChange });
  latest.current = { docId, onChange };
  const loaded = useRef(docId);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit, TextStyleKit, Placeholder.configure({ placeholder: "Begin writing…" })],
    content,
    onUpdate: ({ editor: e }) => latest.current.onChange(latest.current.docId, e.getHTML()),
  });

  // Pick up changes made in the open-book view.
  useEffect(() => {
    if (!editor) return;
    const switched = loaded.current !== docId;
    loaded.current = docId;
    if ((switched || !editor.isFocused) && editor.getHTML() !== content) editor.commands.setContent(content, { emitUpdate: false });
  }, [content, docId, editor]);

  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? {
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), p: e.isActive("paragraph"),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"),
      font: String(e.getAttributes("textStyle")["fontFamily"] ?? ""), size: String(e.getAttributes("textStyle")["fontSize"] ?? ""),
    } : null,
  });
  if (!editor || !st) return <div className="h-[60vh]" />;
  const c = () => editor.chain().focus();

  return (
    <div>
      <div className="sticky top-14 z-20 mb-6 flex flex-wrap items-center gap-1 rounded-md border border-border bg-card/95 p-1.5 backdrop-blur" role="toolbar" aria-label="Formatting">
        <select aria-label="Font" className="h-8 rounded bg-secondary px-2 text-xs" value={st.font}
          onChange={(e) => e.target.value ? c().setFontFamily(e.target.value).run() : c().unsetFontFamily().run()}>
          <option value="">Book font</option>
          {BOOK_FONTS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
        <select aria-label="Text size" className="h-8 rounded bg-secondary px-2 text-xs" value={st.size}
          onChange={(e) => e.target.value ? c().setFontSize(e.target.value).run() : c().unsetFontSize().run()}>
          <option value="">Size</option>
          {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <Sep />
        <T label="Paragraph" on={st.p} run={() => c().setParagraph().run()}><Pilcrow /></T>
        <T label="Heading" on={st.h2} run={() => c().toggleHeading({ level: 2 }).run()}><Heading2 /></T>
        <T label="Subheading" on={st.h3} run={() => c().toggleHeading({ level: 3 }).run()}><Heading3 /></T>
        <Sep />
        <T label="Bold" on={st.bold} run={() => c().toggleBold().run()}><Bold /></T>
        <T label="Italic" on={st.italic} run={() => c().toggleItalic().run()}><Italic /></T>
        <T label="Underline" on={st.underline} run={() => c().toggleUnderline().run()}><Underline /></T>
        <Sep />
        <T label="Bulleted list" on={st.ul} run={() => c().toggleBulletList().run()}><List /></T>
        <T label="Numbered list" on={st.ol} run={() => c().toggleOrderedList().run()}><ListOrdered /></T>
        <T label="Quote" on={st.quote} run={() => c().toggleBlockquote().run()}><Quote /></T>
        <Sep />
        <T label="Undo" on={false} run={() => c().undo().run()}><Undo2 /></T>
        <T label="Redo" on={false} run={() => c().redo().run()}><Redo2 /></T>
      </div>
      <div className="manuscript text-lg leading-relaxed" style={{ fontFamily }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Sep() { return <span className="mx-1 h-5 w-px bg-border" />; }
function T({ label, on, run, children }: { label: string; on: boolean; run: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} title={label} onClick={run}
      className={`grid size-8 place-items-center rounded [&_svg]:size-4 ${on ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
      {children}
    </button>
  );
}
