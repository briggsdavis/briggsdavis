import { useMutation, useQuery } from "convex/react"
import { ArrowUpRight, House } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import DeleteButton from "@/components/delete-button"
import { primaryButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import {
  duration,
  formatDate,
  housingSorted,
  isHome,
  localToday,
  urgency,
  type Internship,
} from "@/lib/internships"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"

type Changes = Partial<Omit<Internship, "_id" | "_creationTime">>
type Save = (changes: Changes) => Promise<boolean>
type TextField = "company" | "location" | "role" | "deadline" | "start" | "end" | "link"

const columns = [
  { label: "Company", width: "w-36" },
  { label: "Location", width: "w-34" },
  { label: "Role", width: "w-44" },
  { label: "Deadline", width: "w-33" },
  { label: "Start", width: "w-33" },
  { label: "End", width: "w-33" },
  { label: "Duration", width: "w-28" },
  { label: "Link", width: "w-32" },
  { label: "Sent", width: "w-16" },
  { label: "Housing", width: "w-32" },
]

const tones = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-900",
  red: "bg-red-100 text-red-800",
  blue: "bg-brand/10 text-brand",
}
const urgencyTones = { missed: tones.red, urgent: tones.amber, soon: tones.blue }
const housingOptions = {
  unknown: { label: "Covered?", tone: tones.amber },
  covered: { label: "Covered", tone: tones.green },
  notCovered: { label: "Not covered", tone: tones.red },
}

const chip =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
const cell = "border-b border-border/50 px-1 py-1.5 align-middle"
// The company stays in view while the rest scrolls sideways.
const pinned = "sm:sticky sm:left-0 sm:z-10"

/** One cell to type in. It saves when left, or on Enter, and Escape puts the old text back. */
function EditCell({
  row,
  field,
  label,
  save,
  type = "text",
  className = "",
}: {
  row: Internship
  field: TextField
  label: string
  save: Save
  type?: "text" | "date"
  className?: string
}) {
  const saved = row[field]
  const [draft, setDraft] = useState<string>()

  async function commit(value: string) {
    if (value === saved) {
      setDraft(undefined)
      return
    }
    const ok = await save({ [field]: value })
    // Anything typed since then stays.
    if (ok) setDraft((current) => (current === value ? undefined : current))
  }

  return (
    <input
      type={type}
      aria-label={`${label}, ${row.company || "new internship"}`}
      data-company={field === "company" ? row._id : undefined}
      value={draft ?? saved}
      placeholder={type === "text" ? label : undefined}
      title={type === "text" ? saved : undefined}
      maxLength={type === "date" ? undefined : field === "link" ? 2000 : 200}
      min={type === "date" ? "2000-01-01" : undefined}
      max={type === "date" ? "2099-12-31" : undefined}
      onChange={(event) => {
        const { value } = event.target
        setDraft(value)
        // A date picked from the calendar saves at once. A half-typed year does not.
        if (type === "date" && value.startsWith("20")) void commit(value)
      }}
      onBlur={() => {
        if (draft !== undefined) void commit(draft)
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === "Enter") event.currentTarget.blur()
        if (event.key === "Escape") setDraft(undefined)
      }}
      className={`min-h-9 w-full min-w-0 rounded-lg bg-transparent px-2 text-base text-ellipsis transition-colors outline-none placeholder:text-muted-foreground/60 hover:bg-secondary/70 focus:bg-white focus:ring-2 focus:ring-brand sm:text-sm ${className}`}
    />
  )
}

function Housing({ row, save, canEdit }: { row: Internship; save: Save; canEdit: boolean }) {
  if (isHome(row.location)) {
    return (
      <span className={`${chip} ${tones.green}`} title={`Housing is sorted in ${row.location}`}>
        <House aria-hidden="true" className="size-3.5" />
        Sorted
      </span>
    )
  }
  if (!row.location && row.housing === "unknown") {
    return <span className="px-2 text-xs text-muted-foreground">Add a location</span>
  }

  const { label, tone } = housingOptions[row.housing]
  if (!canEdit) {
    return (
      <span className={`${chip} ${tone}`}>{row.housing === "unknown" ? "Not known" : label}</span>
    )
  }

  return (
    <select
      aria-label={`Is housing covered, ${row.company || "new internship"}`}
      value={row.housing}
      onChange={(event) => void save({ housing: event.target.value as Internship["housing"] })}
      className={`min-h-8 cursor-pointer rounded-full px-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand ${tone}`}
    >
      {Object.entries(housingOptions).map(([value, option]) => (
        <option key={value} value={value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function Row({
  row,
  canEdit,
  today,
  save,
  remove,
}: {
  row: Internship
  canEdit: boolean
  today: string
  save: Save
  remove: () => Promise<unknown>
}) {
  const length = duration(row)
  const due = urgency(row, today)
  const background = row.sent ? "bg-emerald-50" : "bg-white"

  const text = (field: TextField, label: string, className?: string) =>
    canEdit ? (
      <EditCell row={row} field={field} label={label} save={save} className={className} />
    ) : (
      <span className={`block px-2 text-sm wrap-anywhere ${className ?? ""}`}>{row[field]}</span>
    )
  const date = (field: "deadline" | "start" | "end", label: string) =>
    canEdit ? (
      <EditCell
        row={row}
        field={field}
        label={label}
        save={save}
        type="date"
        className={row[field] ? "" : "text-muted-foreground/70"}
      />
    ) : (
      <span className="block px-2 text-sm whitespace-nowrap">{formatDate(row[field])}</span>
    )

  return (
    <tr className={`${background} transition-colors duration-300`}>
      <th
        scope="row"
        className={`${cell} ${pinned} ${background} text-left font-medium transition-colors duration-300`}
      >
        {text("company", "Company", "font-medium")}
      </th>
      <td className={cell}>{text("location", "Location")}</td>
      <td className={cell}>{text("role", "Role")}</td>
      <td className={cell}>
        {date("deadline", "Deadline")}
        {due ? (
          <span className={`${chip} mx-2 mt-0.5 mb-1 py-0.5 ${urgencyTones[due.level]}`}>
            {due.label}
          </span>
        ) : null}
      </td>
      <td className={cell}>{date("start", "Start")}</td>
      <td className={cell}>{date("end", "End")}</td>
      <td className={cell}>
        {length ? (
          <span
            title={length.valid ? `${length.days} days` : undefined}
            className={`${chip} mx-1 ${length.valid ? tones.blue : tones.red}`}
          >
            {length.label}
          </span>
        ) : null}
      </td>
      <td className={cell}>
        <div className="flex items-center gap-1">
          {canEdit ? text("link", "Link") : null}
          {/^https?:\/\//i.test(row.link) ? (
            <a
              href={row.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open the internship at ${row.company || "this company"}`}
              title={row.link}
              className={`${chip} ${tones.blue} min-h-8 shrink-0 transition-colors hover:bg-brand hover:text-white focus-visible:outline-2`}
            >
              {canEdit ? null : "Open"}
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          ) : null}
        </div>
      </td>
      <td className={`${cell} text-center`}>
        <input
          type="checkbox"
          checked={row.sent}
          disabled={!canEdit}
          onChange={(event) => void save({ sent: event.target.checked })}
          aria-label={`Application sent, ${row.company || "new internship"}`}
          className="step-check size-5 align-middle accent-emerald-600 disabled:pointer-events-none"
        />
      </td>
      <td className={cell}>
        <Housing row={row} save={save} canEdit={canEdit} />
      </td>
      {canEdit ? (
        <td className={cell}>
          <DeleteButton title={row.company || "Untitled internship"} onDelete={remove} />
        </td>
      ) : null}
    </tr>
  )
}

function Count({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <li className={`${chip} ${tones[tone]}`}>{children}</li>
}

export default function AdminInternships() {
  const data = useQuery(api.internships.list)
  const create = useMutation(api.internships.create)
  const remove = useMutation(api.internships.remove)
  const update = useMutation(api.internships.update).withOptimisticUpdate(
    (store, { id, changes }) => {
      const current = store.getQuery(api.internships.list)
      if (!current) return
      store.setQuery(
        api.internships.list,
        {},
        {
          ...current,
          internships: current.internships.map((row) =>
            row._id === id ? { ...row, ...changes } : row,
          ),
        },
      )
    },
  )
  const [today] = useState(localToday)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState("")
  const [added, setAdded] = useState<Id<"internships">>()
  const rows = data?.internships

  // The list already has a new row by the time its id is known, so typing can start right away.
  useEffect(() => {
    if (added) document.querySelector<HTMLElement>(`[data-company="${added}"]`)?.focus()
  }, [added])

  async function add() {
    if (adding) return
    setAdding(true)
    setError("")
    try {
      setAdded(await create({}))
    } catch (cause) {
      setError(errorMessage(cause, "Could not add an internship. Try again."))
    } finally {
      setAdding(false)
    }
  }

  async function save(id: Id<"internships">, changes: Changes) {
    setError("")
    try {
      await update({ id, changes })
      return true
    } catch (cause) {
      setError(errorMessage(cause, "Could not save that change. Try again."))
      return false
    }
  }

  const sent = rows?.filter((row) => row.sent).length ?? 0
  const dueSoon = rows?.filter((row) => urgency(row, today)?.level === "urgent").length ?? 0
  const noHousing = rows?.filter((row) => row.location && !housingSorted(row)).length ?? 0

  return (
    <section>
      <title>Internship Hunt | Briggs Davis</title>

      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Internship Hunt</h1>
          {rows?.length ? (
            <ul className="flex flex-wrap gap-2">
              <Count tone="green">
                {sent} of {rows.length} sent
              </Count>
              {dueSoon ? <Count tone="amber">{dueSoon} due within 7 days</Count> : null}
              {noHousing ? <Count tone="red">{noHousing} without housing</Count> : null}
            </ul>
          ) : null}
        </div>
        {data?.canEdit ? (
          <button type="button" onClick={add} disabled={adding} className={primaryButton}>
            New internship
          </button>
        ) : data ? (
          <p className="text-sm text-muted-foreground">View only. Maxwell edits this list.</p>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="admin-card mb-6 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {!data || !rows ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading internships…
        </output>
      ) : rows.length === 0 ? (
        <p className="admin-card text-muted-foreground">No internships yet.</p>
      ) : (
        <div className="admin-card relative overflow-x-auto overscroll-x-contain p-0">
          <table className="w-full min-w-max table-fixed border-separate border-spacing-0">
            <thead>
              <tr>
                {columns.map(({ label, width }, index) => (
                  <th
                    key={label}
                    scope="col"
                    className={`${width} border-b border-border/70 bg-card px-3 py-3 text-sm font-medium text-muted-foreground ${label === "Sent" ? "text-center" : "text-left"} ${index === 0 ? pinned : ""}`}
                  >
                    {label}
                  </th>
                ))}
                {data.canEdit ? (
                  <th scope="col" className="w-13 border-b border-border/70 bg-card">
                    <span className="sr-only">Delete</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <Row
                  key={row._id}
                  row={row}
                  canEdit={data.canEdit}
                  today={today}
                  save={(changes) => save(row._id, changes)}
                  remove={() => remove({ id: row._id })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
