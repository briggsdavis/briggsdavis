import { useQueries, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { useEffect, useMemo, useState } from "react"
import { api } from "../../convex/_generated/api"

type Report = FunctionReturnType<typeof api.analytics.report>
export type Day = Report["days"][number]
export type PageCount = Report["pages"][number]
export type Count = Report["counts"]["channels"][number]
export type VitalName = keyof Report["vitals"]

export const ranges = [
  { value: 1, label: "Today" },
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "12 months" },
] as const
export type Range = (typeof ranges)[number]["value"]

const dayLength = 24 * 60 * 60 * 1000
const chunkDays = 14
const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10)
const addDays = (day: string, amount: number) =>
  dayOf(Date.parse(`${day}T00:00:00Z`) + amount * dayLength)

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 })
export const formatDecimal = (value: number) => decimal.format(value)
export const formatPercent = (value: number) => percent.format(value)
export const formatCount = (value: number) =>
  value < 10_000 ? whole.format(value) : compact.format(value)

export function formatDuration(value: number) {
  const seconds = Math.round(value)
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}

const shortDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})
export const formatDay = (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`))

function emptyDay(day: string): Day {
  return {
    day,
    visits: 0,
    visitors: 0,
    bounces: 0,
    seconds: 0,
    inquiries: 0,
    hours: Array.from({ length: 24 }, () => 0),
  }
}

// Report queries read a bounded number of visits, so long ranges are split up. The chunks sit on
// fixed boundaries, which keeps finished ones cached.
function chunksFor(from: string, to: string) {
  const chunks: { from: string; to: string }[] = []
  let start = from
  while (start <= to) {
    const index = Math.floor(Date.parse(`${start}T00:00:00Z`) / dayLength / chunkDays)
    const end = dayOf(((index + 1) * chunkDays - 1) * dayLength)
    chunks.push({ from: start, to: end < to ? end : to })
    start = addDays(end, 1)
  }
  return chunks
}

function useReports(from: string, to: string) {
  // Convex subscribes again whenever this object changes.
  const queries = useMemo(
    () =>
      Object.fromEntries(
        chunksFor(from, to).map((args) => [args.from, { query: api.analytics.report, args }]),
      ),
    [from, to],
  )
  const results: Record<string, Report | Error | undefined> = useQueries(queries)
  const reports: Report[] = []
  for (const result of Object.values(results)) {
    if (result instanceof Error) throw result
    if (result === undefined) return undefined
    reports.push(result)
  }
  return reports
}

function mergeCounts(lists: Count[][]) {
  const merged = new Map<string, Count>()
  for (const item of lists.flat()) {
    const current = merged.get(item.name)
    merged.set(
      item.name,
      current
        ? {
            name: item.name,
            views: current.views + item.views,
            visits: current.visits + item.visits,
            inquiries: current.inquiries + item.inquiries,
          }
        : item,
    )
  }
  return [...merged.values()].toSorted((a, b) => b.views - a.views || b.visits - a.visits)
}

function mergePages(lists: PageCount[][]) {
  const merged = new Map<string, PageCount>()
  for (const item of lists.flat()) {
    const current = merged.get(item.name)
    merged.set(
      item.name,
      current
        ? {
            name: item.name,
            views: current.views + item.views,
            visits: current.visits + item.visits,
            measured: current.measured + item.measured,
            seconds: current.seconds + item.seconds,
            scroll: current.scroll + item.scroll,
            lcp: [...current.lcp, ...item.lcp],
          }
        : item,
    )
  }
  return [...merged.values()].toSorted((a, b) => b.views - a.views)
}

export const viewsOf = (day: Day) => day.hours.reduce((sum, value) => sum + value, 0)

function totalsOf(days: Day[]) {
  const totals = { views: 0, visits: 0, visitors: 0, bounces: 0, seconds: 0, inquiries: 0 }
  for (const day of days) {
    totals.views += viewsOf(day)
    totals.visits += day.visits
    totals.visitors += day.visitors
    totals.bounces += day.bounces
    totals.seconds += day.seconds
    totals.inquiries += day.inquiries
  }
  return totals
}
export type Totals = ReturnType<typeof totalsOf>

/** Three quarters of visits were at least this good, the measure Google uses. */
export function percentile75(values: number[]) {
  if (values.length === 0) return undefined
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.75) - 1]
}

function useNow(interval: number) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / interval) * interval)
  useEffect(() => {
    const timer = setInterval(
      () => setNow(Math.floor(Date.now() / interval) * interval),
      interval / 4,
    )
    return () => clearInterval(timer)
  }, [interval])
  return now
}

export function useOverview() {
  const minute = 60_000
  const now = useNow(minute)
  const overview = useQuery(api.analytics.overview, { since: now - 5 * minute })
  // The answer from a minute ago, shown while the next one loads.
  const last = useQuery(api.analytics.overview, { since: now - 6 * minute })
  return overview ?? last
}

export function useAnalytics(range: Range) {
  const today = dayOf(useNow(60_000))
  const from = addDays(today, 1 - range)
  const previousFrom = addDays(from, -range)
  const current = useReports(from, today)
  const previous = useReports(previousFrom, addDays(from, -1))

  if (!current || !previous) return undefined

  const byDay = new Map(current.flatMap((report) => report.days).map((day) => [day.day, day]))
  const days = Array.from({ length: range }, (_, index) => {
    const day = addDays(from, index)
    return byDay.get(day) ?? emptyDay(day)
  })
  const counts = (name: keyof Report["counts"]) =>
    mergeCounts(current.map((report) => report.counts[name]))
  const vitals = (name: VitalName) => current.flatMap((report) => report.vitals[name])

  return {
    range,
    previousFrom,
    days,
    totals: totalsOf(days),
    previous: totalsOf(previous.flatMap((report) => report.days)),
    channels: counts("channels"),
    sources: counts("sources"),
    campaigns: counts("campaigns"),
    landings: counts("landings"),
    countries: counts("countries"),
    devices: counts("devices"),
    browsers: counts("browsers"),
    systems: counts("systems"),
    pages: mergePages(current.map((report) => report.pages)),
    vitals: {
      lcp: vitals("lcp"),
      inp: vitals("inp"),
      cls: vitals("cls"),
      fcp: vitals("fcp"),
      ttfb: vitals("ttfb"),
    },
    truncated: [...current, ...previous].some((report) => report.truncated),
  }
}
export type Analytics = NonNullable<ReturnType<typeof useAnalytics>>

export type Point = { label: string; views: number; visitors?: number }

const hourLabel = new Intl.DateTimeFormat("en-US", { hour: "numeric" })

/** Points for the main chart: hours for one day, weeks for a long period, otherwise days. */
export function trend({ range, days: all }: Analytics, firstDay: string | null): Point[] {
  // Days before counting began are unknown rather than zero. A week is kept to give it shape.
  const begun = all.findIndex(({ day }) => firstDay !== null && day >= firstDay)
  const days = all.slice(Math.max(0, Math.min(begun === -1 ? all.length : begun, all.length - 7)))

  if (range === 1) {
    const start = Date.parse(`${days[0].day}T00:00:00Z`)
    return days[0].hours
      .slice(0, new Date().getUTCHours() + 1)
      .map((views, hour) => ({ label: hourLabel.format(start + hour * 3_600_000), views }))
  }

  const size = days.length > 90 ? 7 : 1
  const points: Point[] = []
  // Counted back from today, so only the oldest week can be short.
  for (let end = days.length; end > 0; end -= size) {
    const group = days.slice(Math.max(0, end - size), end)
    const { views, visitors } = totalsOf(group)
    points.unshift({
      label:
        size === 1
          ? formatDay(group[0].day)
          : `${formatDay(group[0].day)} to ${formatDay(group[group.length - 1].day)}`,
      views,
      visitors,
    })
  }
  return points
}

/** Page views by weekday (Monday first) and hour, in the reader's time zone. */
export function busyHours(days: Day[]) {
  const grid = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0))
  for (const { day, hours } of days) {
    const start = Date.parse(`${day}T00:00:00Z`)
    hours.forEach((views, hour) => {
      if (!views) return
      const local = new Date(start + hour * 3_600_000)
      grid[(local.getDay() + 6) % 7][local.getHours()] += views
    })
  }
  return grid
}
