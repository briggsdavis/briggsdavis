import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  TextQuote,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react"
import { iconButton } from "@/lib/button-class"

const extensions = [
  StarterKit.configure({ link: { openOnClick: false, defaultProtocol: "https" } }),
]
const readingExtensions = [StarterKit.configure({ link: { openOnClick: true } })]

export const emptyText = JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] })

function parse(content: string) {
  try {
    return JSON.parse(content)
  } catch {
    return JSON.parse(emptyText)
  }
}

export function RichText({ content }: { content: string }) {
  // The dependency rebuilds the text after an edit.
  const editor = useEditor(
    {
      extensions: readingExtensions,
      content: parse(content),
      editable: false,
      editorProps: { attributes: { class: "rich-text" } },
    },
    [content],
  )
  return <EditorContent editor={editor} />
}

type Tool = {
  label: string
  Icon: LucideIcon
  run: (editor: Editor) => void
  active?: (editor: Editor) => boolean
  enabled?: (editor: Editor) => boolean
}

function setLink(editor: Editor) {
  if (editor.isActive("link")) {
    editor.chain().focus().extendMarkRange("link").unsetLink().run()
    return
  }
  const entered = window.prompt("Link address")?.trim()
  if (!entered) return
  const href = /^(https?:|mailto:|tel:)/i.test(entered) ? entered : `https://${entered}`
  if (editor.state.selection.empty)
    editor
      .chain()
      .focus()
      .insertContent({ type: "text", text: entered, marks: [{ type: "link", attrs: { href } }] })
      .run()
  else editor.chain().focus().setLink({ href }).run()
}

const tools: Tool[][] = [
  [
    {
      label: "Bold",
      Icon: Bold,
      run: (editor) => editor.chain().focus().toggleBold().run(),
      active: (editor) => editor.isActive("bold"),
    },
    {
      label: "Italic",
      Icon: Italic,
      run: (editor) => editor.chain().focus().toggleItalic().run(),
      active: (editor) => editor.isActive("italic"),
    },
    {
      label: "Underline",
      Icon: Underline,
      run: (editor) => editor.chain().focus().toggleUnderline().run(),
      active: (editor) => editor.isActive("underline"),
    },
    {
      label: "Strikethrough",
      Icon: Strikethrough,
      run: (editor) => editor.chain().focus().toggleStrike().run(),
      active: (editor) => editor.isActive("strike"),
    },
  ],
  [
    {
      label: "Heading",
      Icon: Heading2,
      run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      active: (editor) => editor.isActive("heading", { level: 2 }),
    },
    {
      label: "Small heading",
      Icon: Heading3,
      run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      active: (editor) => editor.isActive("heading", { level: 3 }),
    },
    {
      label: "Bulleted list",
      Icon: List,
      run: (editor) => editor.chain().focus().toggleBulletList().run(),
      active: (editor) => editor.isActive("bulletList"),
    },
    {
      label: "Numbered list",
      Icon: ListOrdered,
      run: (editor) => editor.chain().focus().toggleOrderedList().run(),
      active: (editor) => editor.isActive("orderedList"),
    },
    {
      label: "Quote",
      Icon: TextQuote,
      run: (editor) => editor.chain().focus().toggleBlockquote().run(),
      active: (editor) => editor.isActive("blockquote"),
    },
    {
      label: "Link",
      Icon: Link2,
      run: setLink,
      active: (editor) => editor.isActive("link"),
    },
  ],
  [
    {
      label: "Undo",
      Icon: Undo2,
      run: (editor) => editor.chain().focus().undo().run(),
      enabled: (editor) => editor.can().undo(),
    },
    {
      label: "Redo",
      Icon: Redo2,
      run: (editor) => editor.chain().focus().redo().run(),
      enabled: (editor) => editor.can().redo(),
    },
  ],
]

function Toolbar({ editor }: { editor: Editor }) {
  const states = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      Object.fromEntries(
        tools.flat().map(({ label, active, enabled }) => [
          label,
          {
            active: active?.(current) ?? false,
            enabled: enabled?.(current) ?? true,
          },
        ]),
      ),
  })

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap gap-x-3 border-b border-border/40 p-1"
    >
      {tools.map((group) => (
        <div key={group[0].label} className="flex flex-wrap">
          {group.map(({ label, Icon, run, active }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={active ? states[label].active : undefined}
              disabled={!states[label].enabled}
              // Keeps the selection in the text.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(editor)}
              className={`${iconButton} ${states[label].active ? "bg-secondary text-foreground" : ""}`}
            >
              <Icon aria-hidden="true" className="size-4" />
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Formatting survives pasting from other apps, as far as the toolbar covers it. */
export function RichTextEditor({
  label,
  content,
  onChange,
}: {
  label: string
  content: string
  onChange: (content: string) => void
}) {
  const editor = useEditor({
    extensions,
    content: parse(content),
    editorProps: {
      attributes: {
        class: "rich-text min-h-48 px-4 py-3.5 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor: current }) => onChange(JSON.stringify(current.getJSON())),
  })

  return (
    <div className="rounded-xl border border-border/60 bg-card/40 transition-colors focus-within:border-foreground focus-within:bg-white">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
