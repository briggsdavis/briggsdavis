import { useMutation, useQuery } from "convex/react"
import { ChevronDown, Search } from "lucide-react"
import { useId, useState } from "react"
import { Link, useNavigate } from "react-router"
import { routes } from "@/app/routes"
import Collapse from "@/components/collapse"
import DeleteButton from "@/components/delete-button"
import MeetingForm from "@/components/meeting-form"
import { emptyText, RichText } from "@/components/rich-text"
import SortableList from "@/components/sortable-list"
import { iconButton, primaryButton, quietButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { formatMeetingDate, reorder } from "@/lib/meetings"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

const plain = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

const chevron = (open: boolean) =>
  `size-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${open ? "" : "-rotate-90"}`

function MeetingSection({ title, content }: { title: string; content: string | undefined }) {
  const [open, setOpen] = useState(false)
  const contentId = useId()

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={contentId}
        className="relative z-10 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left transition duration-200 hover:bg-secondary focus-visible:outline-2"
      >
        <span className="min-w-0 flex-1 wrap-anywhere">{title}</span>
        <ChevronDown aria-hidden="true" className={chevron(open)} />
      </button>
      <Collapse id={contentId} open={open}>
        <div className="max-w-prose px-3 pt-1 pb-4 text-sm">
          {content === undefined ? (
            <p className="text-muted-foreground">Loading…</p>
          ) : content === emptyText ? (
            <p className="text-muted-foreground">No text.</p>
          ) : (
            <RichText content={content} />
          )}
        </div>
      </Collapse>
    </li>
  )
}

function Meeting({ meeting, words }: { meeting: Doc<"meetings">; words: string[] }) {
  const remove = useMutation(api.meetings.remove)
  const [open, setOpen] = useState(false)
  // The text loads the first time the meeting is opened.
  const [opened, setOpened] = useState(false)
  const { _id: id, title, date, sections } = meeting
  const full = useQuery(api.meetings.get, opened ? { id } : "skip")
  const contentId = useId()

  // While searching, name the sections that matched.
  const matches = words.length
    ? sections.filter((section) => words.some((word) => plain(section.title).includes(word)))
    : []
  const count = `${sections.length} ${sections.length === 1 ? "section" : "sections"}`

  return (
    <>
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => {
            setOpen(!open)
            setOpened(true)
          }}
          aria-expanded={open}
          aria-controls={contentId}
          aria-label={`Sections of ${title}`}
          className={`${iconButton} relative z-10 -ml-2`}
        >
          <ChevronDown aria-hidden="true" className={chevron(open)} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-medium tracking-tight wrap-anywhere sm:text-2xl">
            {/* The link covers the whole card. The buttons sit above it. */}
            <Link
              to={routes.adminMeeting(id)}
              className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:outline-2"
            >
              {title}
            </Link>
          </h2>
          <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
            {formatMeetingDate(date)}, {count}
            {matches.length ? `. Found in ${matches.map((item) => item.title).join(", ")}` : ""}
          </p>
        </div>
        <div className="relative z-10">
          <DeleteButton title={title} onDelete={() => remove({ id })} />
        </div>
      </div>

      <Collapse id={contentId} open={open}>
        {sections.length ? (
          <ul className="mt-4 divide-y divide-border/40 border-t border-border/40 pt-1 sm:ml-10">
            {sections.map((section) => (
              <MeetingSection
                key={section.id}
                title={section.title}
                content={full?.sections.find((item) => item.id === section.id)?.content}
              />
            ))}
          </ul>
        ) : (
          <p className="pt-4 text-sm text-muted-foreground sm:ml-10">No sections yet.</p>
        )}
      </Collapse>
    </>
  )
}

export default function AdminMeetings() {
  const navigate = useNavigate()
  const meetings = useQuery(api.meetings.list)
  const create = useMutation(api.meetings.create)
  const move = useMutation(api.meetings.move).withOptimisticUpdate((store, args) => {
    const list = store.getQuery(api.meetings.list)
    if (!list) return
    const from = list.findIndex((item) => item._id === args.id)
    const target = list.findIndex((item) => item._id === args.target)
    if (from !== -1 && target !== -1)
      store.setQuery(api.meetings.list, {}, reorder(list, from, target))
  })
  const [creating, setCreating] = useState(false)
  // A new key clears the form each time it closes.
  const [formKey, setFormKey] = useState(0)
  const [search, setSearch] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [error, setError] = useState("")

  const words = plain(search).split(/\s+/).filter(Boolean)
  const filtered = words.length > 0 || from !== "" || to !== ""
  const shown = meetings?.filter(({ title, date, sections }) => {
    const text = plain([title, ...sections.map((section) => section.title)].join(" "))
    return (
      (!from || date >= from) && (!to || date <= to) && words.every((word) => text.includes(word))
    )
  })

  async function moveTo(meeting: Doc<"meetings">, index: number) {
    if (!shown) return
    setError("")
    try {
      await move({
        id: meeting._id,
        target: shown[index]._id,
        after: index > shown.indexOf(meeting),
      })
    } catch (cause) {
      setError(errorMessage(cause, "Could not move the meeting. Try again."))
    }
  }

  return (
    <section>
      <title>Meeting notes | Briggs Davis</title>

      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Meeting notes</h1>
        {creating ? null : (
          <button type="button" onClick={() => setCreating(true)} className={primaryButton}>
            New meeting
          </button>
        )}
      </div>

      <Collapse open={creating}>
        <div className="admin-card mb-6 py-0">
          <MeetingForm
            key={formKey}
            active={creating}
            onSave={async (details) => navigate(routes.adminMeeting(await create(details)))}
            close={() => {
              setCreating(false)
              setFormKey((key) => key + 1)
            }}
          />
        </div>
      </Collapse>

      {meetings?.length ? (
        <search className="admin-card mb-6 flex flex-wrap items-end gap-4 py-4">
          <label className="relative min-w-0 flex-1 basis-64">
            <span className="sr-only">Search meeting and section titles</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search meeting and section titles"
              className={`${inputClass} pl-11`}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
              className={inputClass}
            />
          </label>
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                setSearch("")
                setFrom("")
                setTo("")
              }}
              className={`${quietButton} mb-1.5`}
            >
              Clear
            </button>
          ) : null}
        </search>
      ) : null}

      {error ? (
        <p role="alert" className="admin-card mb-6 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {shown === undefined ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading meetings…
        </output>
      ) : shown.length === 0 ? (
        <p className="admin-card text-muted-foreground">
          {filtered ? "No meetings match." : "No meetings yet."}
        </p>
      ) : (
        <SortableList
          items={shown}
          getId={(meeting) => meeting._id}
          getTitle={(meeting) => meeting.title}
          onMove={moveTo}
        >
          {(meeting) => <Meeting meeting={meeting} words={words} />}
        </SortableList>
      )}
    </section>
  )
}
