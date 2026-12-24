import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import { StarterKit } from "@tiptap/starter-kit"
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
import { useImperativeHandle, type Ref } from "react"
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

/** Drops empty lines from the end, such as the one left by Enter after a list. */
export function trimText(content: string) {
  const doc = parse(content)
  const lines = [...(doc.content ?? [])]
  while (lines.length > 1 && lines.at(-1).type === "paragraph" && !lines.at(-1).content?.length)
    lines.pop()
  return JSON.stringify({ ...doc, content: lines })
}

export function RichText({
  content,
  onEdit,
}: {
  content: string
  /** Called with the clicked place in the text. Clicking a link or selecting text does not count. */
  onEdit?: (caret: number) => void
}) {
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
  if (!onEdit) return <EditorContent editor={editor} />

  return (
    // The section's title is a button that does the same for keyboards.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <div
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest("a")) return
        if (window.getSelection()?.isCollapsed === false) return
        const place = editor.view.posAtCoords({ left: event.clientX, top: event.clientY })
        onEdit(place?.pos ?? editor.state.doc.content.size)
      }}
      className="cursor-text"
    >
      <EditorContent editor={editor} />
    </div>
  )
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

// Lists, headings and code need Enter for themselves. Touch keyboards have no Shift + Enter.
const enterAddsLine = (editor: Editor) =>
  ["listItem", "heading", "codeBlock"].some((name) => editor.isActive(name)) ||
  window.matchMedia("(pointer: coarse)").matches

/** Formatting survives pasting from other apps, as far as the toolbar covers it. */
export function RichTextEditor({
  label,
  content,
  caret,
  onChange,
  onEnter,
  ref,
}: {
  label: string
  content: string
  /** Where to start typing. Left out, the text is not focused. */
  caret?: number
  onChange: (content: string) => void
  /** Called for Enter in plain text, where Shift + Enter starts a new paragraph instead. */
  onEnter: () => void
  ref?: Ref<{ focus: () => void }>
}) {
  const editor: Editor = useEditor({
    extensions,
    content: parse(content),
    autofocus: caret ?? false,
    editorProps: {
      attributes: {
        class: "rich-text min-h-48 px-4 py-3.5 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
      handleKeyDown: (_view, event) => {
        if (event.key !== "Enter" || event.isComposing) return false
        if (event.metaKey || event.ctrlKey || event.altKey || enterAddsLine(editor)) return false
        if (event.shiftKey)
          return editor.commands.first(({ commands }) => [
            () => commands.createParagraphNear(),
            () => commands.liftEmptyBlock(),
            () => commands.splitBlock(),
          ])
        onEnter()
        return true
      },
    },
    onUpdate: ({ editor: current }) => onChange(JSON.stringify(current.getJSON())),
  })
  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        editor.commands.setTextSelection(editor.state.doc.content.size)
        // The editor's own focus command waits a frame, which loses fast typing.
        editor.view.focus()
      },
    }),
    [editor],
  )

  return (
    <div className="rounded-xl border border-border/60 bg-card/40 transition-colors focus-within:border-foreground focus-within:bg-white">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
