import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"
import { Link, useBlocker, useNavigate, useParams } from "react-router"
import { routes } from "@/app/routes"
import DeleteButton from "@/components/delete-button"
import MeetingForm from "@/components/meeting-form"
import { emptyText, RichText, RichTextEditor, trimText } from "@/components/rich-text"
import SortableList from "@/components/sortable-list"
import { primaryButton, quietButton, secondaryButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { formatMeetingDate, reorder } from "@/lib/meetings"
import { api } from "../../convex/_generated/api"

type Meeting = NonNullable<FunctionReturnType<typeof api.meetings.get>>
type Section = Meeting["sections"][number]

const leaveMessage = "Discard your unsaved changes to this section?"

/** Asks before unsaved text is lost, by a link, the back button or closing the tab. */
function useUnsavedWarning(unsaved: boolean) {
  const blocker = useBlocker(unsaved)

  useEffect(() => {
    if (blocker.state !== "blocked") return
    if (window.confirm(leaveMessage)) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])
}

const newSection = () => `new-${crypto.randomUUID()}`
const isNew = (id: string) => id.startsWith("new-")

function SectionForm({
  id,
  section,
  caret,
  onSave,
  onNext,
  setUnsaved,
  close,
}: {
  id: string
  section?: Section
  /** Where to start typing in the text. Left out, typing starts in the title. */
  caret?: number
  onSave: (fields: { title: string; content: string }) => Promise<unknown>
  /** Opens a new section. */
  onNext: () => void
  setUnsaved: Dispatch<SetStateAction<string[]>>
  close: () => void
}) {
  const [title, setTitle] = useState(section?.title ?? "")
  const [content, setContent] = useState(section?.content ?? emptyText)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const form = useRef<HTMLFormElement>(null)
  const text = useRef<{ focus: () => void }>(null)
  const changed = title !== (section?.title ?? "") || content !== (section?.content ?? emptyText)

  useEffect(() => {
    if (!changed) return
    setUnsaved((ids) => [...ids, id])
    return () => setUnsaved((ids) => ids.filter((other) => other !== id))
  }, [changed, id, setUnsaved])

  useEffect(() => {
    if (!section) form.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    // Only when it opens.
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [])

  async function save() {
    if (pending) return
    setPending(true)
    setError("")

    try {
      await onSave({ title, content: trimText(content) })
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the section. Try again."))
      setPending(false)
    }
  }

  // The next section opens at once, while this one is still being saved.
  function saveAndContinue() {
    if (pending || !form.current?.reportValidity()) return
    onNext()
    if (section && !changed) close()
    else void save()
  }

  return (
    <form
      ref={form}
      data-no-drag
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      aria-busy={pending}
      className="grid animate-admin-enter gap-4"
    >
      <label>
        <span className="sr-only">Section title</span>
        <input
          className={`${inputClass} font-medium tracking-tight sm:text-xl`}
          placeholder="Section title"
          // The visitor just asked to edit this.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={caret === undefined}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return
            event.preventDefault()
            text.current?.focus()
          }}
          maxLength={160}
          required
        />
      </label>
      <RichTextEditor
        ref={text}
        label="Text"
        content={content}
        caret={caret}
        onChange={setContent}
        onEnter={saveAndContinue}
      />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!changed || window.confirm(leaveMessage)) close()
          }}
          className={quietButton}
        >
          Cancel
        </button>
        <p className="hidden text-sm text-muted-foreground lg:pointer-fine:block">
          Enter starts the next section. Shift + Enter adds a line.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function MeetingPage({ meeting }: { meeting: Meeting }) {
  const navigate = useNavigate()
  const { _id: id, title, date, sections } = meeting
  const update = useMutation(api.meetings.update)
  const remove = useMutation(api.meetings.remove)
  const addSection = useMutation(api.meetings.addSection)
  const updateSection = useMutation(api.meetings.updateSection)
  const removeSection = useMutation(api.meetings.removeSection)
  const moveSection = useMutation(api.meetings.moveSection).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.meetings.get, { id })
    if (!current) return
    const from = current.sections.findIndex((section) => section.id === args.id)
    if (from === -1) return
    store.setQuery(
      api.meetings.get,
      { id },
      { ...current, sections: reorder(current.sections, from, args.to) },
    )
  })
  const [editingDetails, setEditingDetails] = useState(false)
  // The sections being edited, by ID, including new ones. A meeting without notes starts with a new one.
  const [open, setOpen] = useState<{ id: string; caret?: number }[]>(
    sections.length ? [] : [{ id: newSection() }],
  )
  const [unsaved, setUnsaved] = useState<string[]>([])
  useUnsavedWarning(unsaved.length > 0)
  const [error, setError] = useState("")
  const added = open.filter((form) => isNew(form.id))

  // Sections with unsaved changes stay open. The others close, so the page stays tidy.
  const edit = (section: string, caret?: number) =>
    setOpen((forms) => [
      ...forms.filter((form) => form.id !== section && unsaved.includes(form.id)),
      { id: section, caret },
    ])
  const openNext = (section: string) =>
    setOpen((forms) => [
      ...forms.filter((form) => form.id === section || unsaved.includes(form.id)),
      { id: newSection() },
    ])
  const close = (section: string) => setOpen((forms) => forms.filter((form) => form.id !== section))

  async function moveTo(section: Section, to: number) {
    setError("")
    try {
      await moveSection({ id: section.id, to })
    } catch (cause) {
      setError(errorMessage(cause, "Could not move the section. Try again."))
    }
  }

  return (
    <section>
      <title>{`${title} | Briggs Davis`}</title>

      <Link to={routes.adminMeetings} className={secondaryButton}>
        Meeting notes
      </Link>

      <div className="admin-card mt-4 py-0">
        <div className="border-b border-foreground/30">
          {editingDetails ? (
            <MeetingForm
              active
              meeting={meeting}
              onSave={async (details, entered) => {
                await update({ id, ...details })
                if (entered) edit(sections[0]?.id ?? newSection())
              }}
              close={() => setEditingDetails(false)}
            />
          ) : (
            <div className="flex animate-admin-enter flex-wrap items-center justify-between gap-6 py-6">
              <div className="min-w-0">
                <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{title}</h1>
                <p className="mt-2 text-muted-foreground">{formatMeetingDate(date)}</p>
              </div>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setEditingDetails(true)}
                  className={quietButton}
                >
                  Edit
                </button>
                <DeleteButton
                  title={title}
                  onDelete={async () => {
                    await remove({ id })
                    navigate(routes.adminMeetings, { replace: true })
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {error ? (
          <p role="alert" className="pt-5 text-sm text-red-800">
            {error}
          </p>
        ) : null}

        <div className="divide-y divide-border/40">
          {sections.length ? (
            <SortableList
              joined
              items={sections}
              getId={(section) => section.id}
              getTitle={(section) => section.title}
              onMove={moveTo}
            >
              {(section) => {
                const form = open.find((item) => item.id === section.id)
                if (form)
                  return (
                    <SectionForm
                      id={section.id}
                      section={section}
                      caret={form.caret}
                      onSave={(fields) => updateSection({ id: section.id, ...fields })}
                      onNext={() => openNext(section.id)}
                      setUnsaved={setUnsaved}
                      close={() => close(section.id)}
                    />
                  )

                return (
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="min-w-0 flex-1 text-xl font-medium tracking-tight wrap-anywhere">
                        <button
                          type="button"
                          onClick={() => edit(section.id)}
                          className="w-full cursor-text rounded-sm py-2 text-left focus-visible:outline-2"
                        >
                          <span className="sr-only">Edit </span>
                          {section.title}
                        </button>
                      </h2>
                      <DeleteButton
                        title={section.title}
                        onDelete={() => removeSection({ id: section.id })}
                      />
                    </div>
                    <RichText
                      content={section.content}
                      onEdit={(caret) => edit(section.id, caret)}
                    />
                  </div>
                )
              }}
            </SortableList>
          ) : null}

          {added.map((form) => (
            <div key={form.id} className="py-5">
              <SectionForm
                id={form.id}
                onSave={(fields) => addSection({ meeting: id, ...fields })}
                onNext={() => openNext(form.id)}
                setUnsaved={setUnsaved}
                close={() => close(form.id)}
              />
            </div>
          ))}
          {added.length ? null : (
            <div className="py-5">
              <button type="button" onClick={() => edit(newSection())} className={secondaryButton}>
                Add section
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default function AdminMeeting() {
  const { id = "" } = useParams()
  const meeting = useQuery(api.meetings.get, { id })

  if (meeting === undefined)
    return (
      <output className="admin-card block text-sm text-muted-foreground">Loading meeting…</output>
    )
  if (!meeting)
    return (
      <div className="admin-card">
        <h1 className="text-3xl font-semibold tracking-tight">Meeting not found.</h1>
        <Link to={routes.adminMeetings} className="mt-6 inline-block text-sm">
          Back to meeting notes
        </Link>
      </div>
    )

  return <MeetingPage key={meeting._id} meeting={meeting} />
}
