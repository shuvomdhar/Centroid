"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import CodeBlock from "@tiptap/extension-code-block";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { TextSelection } from "@tiptap/pm/state";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  SquareCode,
  Strikethrough,
  Undo2,
  Underline as UnderlineIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface RichTextEditorProps {
  /** HTML stored in the backend string field. */
  html: string;
  /** Changes this key when a different record is opened. */
  contentKey: string | number;
  /** Accessible name for the editable region (e.g. "Content"). */
  label: string;
  placeholder?: string;
  minHeightClass?: string;
  /**
   * Caps the writing area. Past it the content scrolls instead of growing the
   * surrounding dialog or page.
   */
  maxHeightClass?: string;
  /** Deleted records are shown read-only. */
  editable?: boolean;
  onChange: (html: string, text: string) => void;
}

function ToolButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={active ? "default" : "ghost"}
      size="icon-sm"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />;
}

/**
 * The stock toggle turns every selected text block into its own code block.
 * When the selection spans multiple blocks, join them into one code block
 * instead, keeping the line breaks between them.
 */
const SelectionCodeBlock = CodeBlock.extend({
  addCommands() {
    return {
      ...this.parent?.(),
      toggleCodeBlock:
        (attributes) =>
        ({ state, dispatch, commands }) => {
          const { $from, $to } = state.selection;

          // A selection inside one block keeps the standard toggle, so
          // clicking the button again turns the code block back into text.
          if ($from.depth > 0 && $from.sameParent($to)) {
            return commands.toggleNode(this.name, "paragraph", attributes);
          }

          const { doc, schema } = state;
          const start = $from.depth > 0 ? $from.before(1) : $from.pos;
          const end =
            $to.depth === 0
              ? $to.pos
              : $to.parentOffset === 0
                ? $to.before(1)
                : $to.after(1);

          if (end <= start) {
            return commands.toggleNode(this.name, "paragraph", attributes);
          }

          const text = doc.textBetween(start, end, "\n", "\n");
          const node = schema.nodes[this.name].create(
            attributes ?? null,
            text ? schema.text(text) : null
          );
          const tr = state.tr.replaceWith(start, end, node);
          tr.setSelection(
            TextSelection.create(tr.doc, start + node.nodeSize - 1)
          );
          if (dispatch) dispatch(tr.scrollIntoView());
          return true;
        },
    };
  },
});

/** Rich text editor with the shared formatting toolbar used by notes and ideas. */
export function RichTextEditor({
  html,
  contentKey,
  label,
  placeholder = "Start writing…",
  minHeightClass = "min-h-48",
  maxHeightClass = "max-h-[50vh]",
  editable = true,
  onChange,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
      }),
      SelectionCodeBlock,
      Underline,
      Placeholder.configure({ placeholder }),
    ],
    content: html,
    editorProps: {
      attributes: {
        class: cn(
          "tiptap overflow-y-auto px-4 py-3 outline-none",
          minHeightClass,
          maxHeightClass
        ),
        "aria-label": label,
        role: "textbox",
      },
    },
    onUpdate: ({ editor: current }) => {
      onChangeRef.current(current.getHTML(), current.getText());
    },
  });

  const lastKey = useRef<string | number | null>(null);

  useEffect(() => {
    if (!editor || lastKey.current === contentKey) return;
    lastKey.current = contentKey;
    editor.commands.setContent(html, { emitUpdate: false });
  }, [editor, contentKey, html]);

  useEffect(() => {
    if (editor) editor.setEditable(editable);
  }, [editor, editable]);

  if (!editor) {
    return (
      <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
        <div className="h-10 border-b border-border bg-surface-container-low" />
        <div className="h-48 animate-pulse bg-surface-container-low/60" />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      {editable && (
      <div
        role="toolbar"
        aria-label="Text formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-border bg-surface-container-low px-2 py-1.5"
      >
        <ToolButton
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Strikethrough"
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Inline code"
          active={editor.isActive("code")}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code aria-hidden="true" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Clear formatting"
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          <RemoveFormatting aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Heading 1"
          active={editor.isActive("heading", { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Heading 2"
          active={editor.isActive("heading", { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Heading 3"
          active={editor.isActive("heading", { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 aria-hidden="true" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Bulleted list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Quote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Code block"
          active={editor.isActive("codeBlock")}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <SquareCode aria-hidden="true" />
        </ToolButton>

        <Divider />

        <ToolButton
          label="Undo"
          disabled={!editor.can().chain().focus().undo().run()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 aria-hidden="true" />
        </ToolButton>
        <ToolButton
          label="Redo"
          disabled={!editor.can().chain().focus().redo().run()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 aria-hidden="true" />
        </ToolButton>
      </div>
      )}

      <EditorContent editor={editor} />

      <div className="border-t border-border bg-surface-container-low/60 px-4 py-2">
        <p className="type-body-sm flex items-center gap-1 text-muted-foreground">
          <Pilcrow className="size-3" aria-hidden="true" />
          {editable
            ? "Markdown shortcuts work too — try #, ##, - or 1."
            : "Read-only. This record is deleted."}
        </p>
      </div>
    </div>
  );
}
