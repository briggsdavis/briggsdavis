import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { useEffect, useState, type FormEvent } from "react"
import { Link, useBlocker, useNavigate, useParams } from "react-router"
import { routes } from "@/app/routes"
import DeleteButton from "@/components/delete-button"
import MeetingForm from "@/components/meeting-form"
import { emptyText, RichText, RichTextEditor } from "@/components/rich-text"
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

function SectionForm({
  section,
  onSave,
  close,
}: {
  section?: Section
  onSave: (fields: { title: string; content: string }) => Promise<unknown>
  close: () => void
}) {
  const [title, setTitle] = useState(section?.title ?? "")
  const [content, setContent] = useState(section?.content ?? emptyText)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const changed = title !== (section?.title ?? "") || content !== (section?.content ?? emptyText)
  useUnsavedWarning(changed)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError("")

    try {
      await onSave({ title, content })
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the section. Try again."))
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={pending} className="grid animate-admin-enter gap-5">
      <label className="grid gap-2 text-sm">
        Section title
        <input
          className={inputClass}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          required
        />
      </label>
      <div className="grid gap-2 text-sm">
        <span aria-hidden="true">Text</span>
        <RichTextEditor label="Text" content={content} onChange={setContent} />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : section ? "Save changes" : "Add section"}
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
  // One section at a time: its ID, or "new". A meeting without notes starts with one open.
  const [open, setOpen] = useState<string | undefined>(sections.length ? undefined : "new")
  const [error, setError] = useState("")
  const close = () => setOpen(undefined)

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

      <Link to={routes.adminMeetings} className={`${quietButton} -ml-4`}>
        Meeting notes
      </Link>

      {editingDetails ? (
        <div className="admin-card mt-2 mb-4 py-0">
          <MeetingForm
            meeting={meeting}
            onSave={(details) => update({ id, ...details })}
            close={() => setEditingDetails(false)}
          />
        </div>
      ) : (
        <div className="admin-card mt-2 mb-4 flex animate-admin-enter flex-wrap items-center justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{title}</h1>
            <p className="mt-3 text-muted-foreground">{formatMeetingDate(date)}</p>
          </div>
          <div className="flex items-start">
            <button type="button" onClick={() => setEditingDetails(true)} className={quietButton}>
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

      {error ? (
        <p role="alert" className="mb-4 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {sections.length ? (
        <SortableList
          items={sections}
          getId={(section) => section.id}
          getTitle={(section) => section.title}
          onMove={moveTo}
        >
          {(section) =>
            open === section.id ? (
              <SectionForm
                section={section}
                onSave={(fields) => updateSection({ id: section.id, ...fields })}
                close={close}
              />
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
                  <h2 className="min-w-0 flex-1 basis-48 py-1.5 text-xl font-medium tracking-tight wrap-anywhere sm:text-2xl">
                    {section.title}
                  </h2>
                  <div className="flex items-start">
                    <button
                      type="button"
                      onClick={() => setOpen(section.id)}
                      disabled={open !== undefined}
                      title={open === undefined ? undefined : "Finish the open section first"}
                      aria-label={`Edit ${section.title}`}
                      className={quietButton}
                    >
                      Edit
                    </button>
                    <DeleteButton
                      title={section.title}
                      onDelete={() => removeSection({ id: section.id })}
                    />
                  </div>
                </div>
                <div className="mt-2 max-w-prose">
                  <RichText content={section.content} />
                </div>
              </div>
            )
          }
        </SortableList>
      ) : null}

      {open === "new" ? (
        <div className="admin-card mt-4">
          <SectionForm onSave={(fields) => addSection({ meeting: id, ...fields })} close={close} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen("new")}
          disabled={open !== undefined}
          className={`${secondaryButton} mt-4`}
        >
          Add section
        </button>
      )}
    </section>
  )
}

export default function AdminMeeting() {
  const { id = "" } = useParams()
  const meeting = useQuery(api.meetings.get, { id })

  if (meeting === undefined)
    return <output className="text-sm text-muted-foreground">Loading meeting…</output>
  if (!meeting)
    return (
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">Meeting not found.</h1>
        <Link to={routes.adminMeetings} className="mt-6 inline-block text-sm">
          Back to meeting notes
        </Link>
      </div>
    )

  return <MeetingPage key={meeting._id} meeting={meeting} />
}
