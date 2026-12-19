"use client";

import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { AlignCenter, AlignLeft, AlignRight, Bold, Heading2, Heading3, Italic, Link2, Link2Off, List, ListOrdered, Minus, Quote, Redo2, Underline, Undo2, type LucideIcon } from "lucide-react";
import { useState } from "react";

/** Produces only markup that lib/validation/sanitize.ts allows. */
export function RichEditor({ label, value, onChange, invalid }: { label: string; value: string; onChange: (html: string) => void; invalid?: boolean }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, code: false, codeBlock: false, strike: false, link: { openOnClick: false, protocols: ["mailto", "tel"] } }),
      TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center", "right"] }),
    ],
    content: value,
    editorProps: { attributes: { class: "rich", role: "textbox", "aria-multiline": "true", "aria-label": label } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });
  if (!editor) return <div className="a-skeleton h-48" />;
  return (
    <div className={`a-prose a-focus overflow-hidden rounded-lg border bg-white ${invalid ? "border-[#b3392c]" : "border-[#d3c7b6]"}`}>
      <Toolbar editor={editor} label={label} />
      <EditorContent editor={editor} />
    </div>
  );
}

/** Separate component: useEditorState only follows an editor that exists when it first runs. */
function Toolbar({ editor, label }: { editor: Editor; label: string }) {
  const [link, setLink] = useState<string | null>(null);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), link: e.isActive("link"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), ul: e.isActive("bulletList"), ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
    }),
  });

  const chain = () => editor.chain().focus();
  const tools: ([string, LucideIcon, () => void, boolean?] | null)[] = [
    ["Bold", Bold, () => chain().toggleBold().run(), on.bold],
    ["Italic", Italic, () => chain().toggleItalic().run(), on.italic],
    ["Underline", Underline, () => chain().toggleUnderline().run(), on.underline],
    null,
    ["Heading", Heading2, () => chain().toggleHeading({ level: 2 }).run(), on.h2],
    ["Subheading", Heading3, () => chain().toggleHeading({ level: 3 }).run(), on.h3],
    ["Bullet list", List, () => chain().toggleBulletList().run(), on.ul],
    ["Numbered list", ListOrdered, () => chain().toggleOrderedList().run(), on.ol],
    ["Quote", Quote, () => chain().toggleBlockquote().run(), on.quote],
    ["Divider", Minus, () => chain().setHorizontalRule().run()],
    null,
    ["Align left", AlignLeft, () => chain().setTextAlign("left").run(), !on.center && !on.right],
    ["Align center", AlignCenter, () => chain().setTextAlign("center").run(), on.center],
    ["Align right", AlignRight, () => chain().setTextAlign("right").run(), on.right],
    null,
    ["Link", Link2, () => setLink(editor.getAttributes("link").href ?? ""), on.link],
    ["Remove link", Link2Off, () => chain().unsetLink().run()],
    null,
    ["Undo", Undo2, () => chain().undo().run()],
    ["Redo", Redo2, () => chain().redo().run()],
  ];
  const valid = link !== null && /^(https?:\/\/\S+|mailto:\S+|tel:\S+|\/(?!\/)\S*)$/i.test(link);
  const apply = () => {
    if (!valid) return;
    if (editor.state.selection.empty && !on.link) chain().insertContent({ type: "text", text: link, marks: [{ type: "link", attrs: { href: link } }] }).run();
    else chain().extendMarkRange("link").setLink({ href: link }).run();
    setLink(null);
  };

  return (
    <>
      <div className="flex flex-wrap gap-0.5 border-b border-[#e6ddd0] bg-[#faf6ef] p-1" role="toolbar" aria-label={`${label}: formatting`}>
        {tools.map((t, i) => {
          if (!t) return <span key={i} className="mx-1 w-px bg-[#e0d6c7]" />;
          const [name, Icon, act, active] = t;
          return <button type="button" key={name} title={name} aria-label={name} aria-pressed={active} onMouseDown={(e) => e.preventDefault()} onClick={act} className={`grid size-8 place-items-center rounded hover:bg-[#ece3d5] ${active ? "bg-[#e6dac6]" : ""}`}><Icon size={16} /></button>;
        })}
      </div>
      {link !== null && (
        <div className="flex gap-2 border-b border-[#e6ddd0] p-2">
          <input autoFocus className="a-input" aria-label="Link address" placeholder="/page or https://…" value={link} onChange={(e) => setLink(e.target.value.trim())} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } if (e.key === "Escape") { e.stopPropagation(); setLink(null); } }} />
          <button type="button" className="a-btn primary" disabled={!valid} onClick={apply}>Add link</button>
          <button type="button" className="a-btn" onClick={() => setLink(null)}>Cancel</button>
        </div>
      )}
    </>
  );
}
