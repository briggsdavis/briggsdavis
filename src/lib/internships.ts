import type { Doc } from "../../convex/_generated/dataModel"

export type Internship = Doc<"internships">

const day = 86_400_000
const time = (date: string) => Date.parse(`${date}T00:00:00Z`)
const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })
export const formatDate = (date: string) => (date ? dateFormat.format(time(date)) : "")

/** The reader's own calendar date, YYYY-MM-DD. */
export function localToday() {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
    .toISOString()
    .slice(0, 10)
}

/** Counts the first and the last day. Undefined until both dates are known. */
export function duration({ start, end }: Internship) {
  if (!start || !end) return undefined
  const days = (time(end) - time(start)) / day + 1
  if (days < 1) return { label: "Check dates", days, valid: false }

  const label =
    days < 14
      ? plural(days, "day")
      : days < 59
        ? plural(Math.round(days / 7), "week")
        : plural(Math.round((days / 30.44) * 2) / 2, "month")
  return { label, days, valid: true }
}

/** How pressing the deadline is. Undefined when there is nothing left to do. */
export function urgency({ deadline, sent }: Internship, today: string) {
  if (!deadline || sent) return undefined
  const days = (time(deadline) - time(today)) / day
  if (days < 0) return { level: "missed", label: "Deadline passed" } as const
  if (days > 14) return undefined
  const label = days === 0 ? "Due today" : `${plural(days, "day")} left`
  return { level: days <= 7 ? "urgent" : "soon", label } as const
}

const homes = /\b(barcelona|zurich|zuerich|ethiopia|addis ababa|mozambique|mocambique|maputo)\b/

/** Places with somewhere to stay already. */
export const isHome = (location: string) =>
  homes.test(location.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase())

export const housingSorted = ({ location, housing }: Internship) =>
  isHome(location) || housing === "covered"
