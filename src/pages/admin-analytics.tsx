import { useState } from "react"
import BarTable, { type Column } from "@/components/analytics/bar-table"
import BusyHours from "@/components/analytics/busy-hours"
import SiteSpeed, { formatSeconds } from "@/components/analytics/site-speed"
import Stat from "@/components/analytics/stat"
import TrendChart from "@/components/analytics/trend-chart"
import {
  formatCount,
  formatDay,
  formatDecimal,
  formatDuration,
  formatPercent,
  percentile75,
  ranges,
  trend,
  useAnalytics,
  useOverview,
  type Analytics,
  type Count,
  type PageCount,
  type Range,
  type Totals,
} from "@/lib/analytics"

const ratio = (amount: number, total: number) => (total ? amount / total : 0)

const viewsColumn: Column<Count | PageCount> = {
  label: "Views",
  value: ({ views }) => formatCount(views),
}
const visitsColumn: Column<Count | PageCount> = {
  label: "Visits",
  value: ({ visits }) => formatCount(visits),
}
const inquiriesColumn: Column<Count> = {
  label: "Inquiries",
  value: ({ inquiries }) => formatCount(inquiries),
}
const sourceColumns = [viewsColumn, visitsColumn, inquiriesColumn]
const pageColumns: Column<PageCount>[] = [
  viewsColumn,
  {
    label: "Time",
    value: ({ measured, seconds }) => (measured ? formatDuration(seconds / measured) : "–"),
  },
  {
    label: "Scrolled",
    value: ({ measured, scroll }) => (measured ? formatPercent(scroll / measured) : "–"),
  },
]
const speedColumns: Column<{ name: string; value: number }>[] = [
  { label: "Shown in", value: ({ value }) => formatSeconds(value) },
]

const byViews = ({ views }: Count | PageCount) => views
const byVisits = ({ visits }: Count) => visits
const byValue = ({ value }: { value: number }) => value

const regions = new Intl.DisplayNames("en", { type: "region", fallback: "code" })
const countryName = (code: string) => (code ? (regions.of(code) ?? code) : "Unknown")
const pageName = (path: string) => (path === "/" ? "Home" : path)

function Stats({ data, comparable }: { data: Analytics; comparable: boolean }) {
  const { totals, previous, range } = data
  // Part of today against all of yesterday would always look like a drop.
  const compared = comparable && range > 1
  const before = (pick: (totals: Totals) => number) => (compared ? pick(previous) : undefined)
  const note = (value: string) => (comparable && range === 1 ? `${value} yesterday` : undefined)
  const perVisit = (value: Totals) => ratio(value.views, value.visits)
  const time = (value: Totals) => ratio(value.seconds, value.visits)
  const bounce = (value: Totals) => ratio(value.bounces, value.visits)
  const conversion = formatPercent(ratio(totals.inquiries, totals.visits))

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-10 lg:grid-cols-4">
      <Stat
        label="Page views"
        value={totals.views}
        previous={before(({ views }) => views)}
        format={formatCount}
        note={note(formatCount(previous.views))}
      />
      <Stat
        label="Visitors"
        value={totals.visitors}
        previous={before(({ visitors }) => visitors)}
        format={formatCount}
        note={note(formatCount(previous.visitors))}
      />
      <Stat
        label="Visits"
        value={totals.visits}
        previous={before(({ visits }) => visits)}
        format={formatCount}
        note={note(formatCount(previous.visits))}
      />
      <Stat
        label="Inquiries"
        value={totals.inquiries}
        previous={before(({ inquiries }) => inquiries)}
        format={formatCount}
        note={totals.visits ? `From ${conversion} of visits` : undefined}
      />
      <Stat
        label="Pages per visit"
        value={perVisit(totals)}
        previous={before(perVisit)}
        format={formatDecimal}
        note={note(formatDecimal(perVisit(previous)))}
      />
      <Stat
        label="Time per visit"
        value={time(totals)}
        previous={before(time)}
        format={formatDuration}
        note={note(formatDuration(time(previous)))}
      />
      <Stat
        label="Left after one page"
        value={bounce(totals)}
        previous={before(bounce)}
        format={formatPercent}
        lowerIsBetter
        note={note(formatPercent(bounce(previous)))}
      />
      <Stat
        label="Visits per visitor"
        value={ratio(totals.visits, totals.visitors)}
        previous={before((value) => ratio(value.visits, value.visitors))}
        format={formatDecimal}
        note="Within one day"
      />
    </dl>
  )
}

function Dashboard({ data, firstDay }: { data: Analytics; firstDay: string | null }) {
  const comparable = firstDay !== null && firstDay <= data.previousFrom
  const slowest = data.pages
    .flatMap(({ name, lcp }) => {
      const value = percentile75(lcp)
      return value === undefined ? [] : [{ name, value }]
    })
    .toSorted((a, b) => b.value - a.value)

  return (
    <div className="grid grid-cols-1 gap-16">
      <Stats data={data} comparable={comparable} />

      <section>
        <h2 className="text-xl font-medium tracking-tight">Traffic</h2>
        <TrendChart points={trend(data, firstDay)} />
      </section>

      <div className="grid grid-cols-1 gap-x-16 gap-y-14 xl:grid-cols-2">
        <BarTable
          title="How people find you"
          nameLabel="Channel"
          rows={data.channels}
          size={byViews}
          columns={sourceColumns}
        />
        <BarTable
          title="Sources"
          nameLabel="Source"
          rows={data.sources}
          size={byViews}
          columns={sourceColumns}
        />
        <BarTable
          title="Most viewed pages"
          nameLabel="Page"
          rows={data.pages}
          size={byViews}
          columns={pageColumns}
          format={pageName}
        />
        <BarTable
          title="First page of a visit"
          nameLabel="Page"
          rows={data.landings.toSorted((a, b) => b.visits - a.visits)}
          size={byVisits}
          columns={[visitsColumn, inquiriesColumn]}
          format={pageName}
        />
        <BarTable
          title="Campaigns"
          nameLabel="Campaign"
          rows={data.campaigns}
          size={byViews}
          columns={sourceColumns}
          empty="No campaigns yet. Add ?utm_source=instagram&utm_campaign=spring to a link you share, and its visits show up here."
        />
        <BusyHours days={data.days} />
      </div>

      <SiteSpeed vitals={data.vitals} />

      <div className="grid grid-cols-1 gap-x-16 gap-y-14 md:grid-cols-2 2xl:grid-cols-3">
        <BarTable
          title="Slowest pages"
          description="Time until the main content is shown."
          nameLabel="Page"
          rows={slowest}
          size={byValue}
          columns={speedColumns}
          format={pageName}
        />
        <BarTable
          title="Countries"
          nameLabel="Country"
          rows={data.countries}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
          format={countryName}
        />
        <BarTable
          title="Devices"
          nameLabel="Device"
          rows={data.devices}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
        />
        <BarTable
          title="Browsers"
          nameLabel="Browser"
          rows={data.browsers}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
        />
        <BarTable
          title="Operating systems"
          nameLabel="System"
          rows={data.systems}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
        />
      </div>
    </div>
  )
}

export default function AdminAnalytics() {
  const [range, setRange] = useState<Range>(30)
  const overview = useOverview()
  // The last charts stay up while another range loads.
  const [shownRange, setShownRange] = useState(range)
  const loading = useAnalytics(range) === undefined
  if (!loading && shownRange !== range) setShownRange(range)
  const shown = useAnalytics(shownRange)

  return (
    <section>
      <title>Analytics | Briggs Davis</title>

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Analytics</h1>
        {overview ? (
          <p className="flex items-center gap-2 text-sm">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${overview.active ? "animate-pulse bg-green-600" : "bg-muted"}`}
            />
            {overview.active === 1 ? "1 visitor" : `${formatCount(overview.active)} visitors`} in
            the last 5 minutes
          </p>
        ) : null}
      </div>

      <fieldset className="mb-10 flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-secondary p-1 text-sm">
        <legend className="sr-only">Period</legend>
        {ranges.map(({ days, label }) => (
          <button
            key={days}
            type="button"
            aria-pressed={range === days}
            onClick={() => setRange(days)}
            className={`min-h-9 cursor-pointer rounded-full px-4 transition duration-200 focus-visible:outline-2 active:scale-95 ${range === days ? "bg-white font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </fieldset>

      {shown && overview ? (
        <div
          aria-busy={loading}
          className={`transition-opacity duration-300 ${loading ? "opacity-50" : ""}`}
        >
          {/* A new key per period replays the entrance animations. */}
          <div key={shown.range} className="animate-admin-enter">
            <Dashboard data={shown} firstDay={overview.firstDay} />
          </div>
          <p className="mt-16 max-w-prose border-t border-border/40 pt-4 text-sm text-muted-foreground">
            {overview.firstDay
              ? `Counting since ${formatDay(overview.firstDay)}. `
              : "Counting starts with the next visit. "}
            Days start at midnight UTC. Known bots and logged-in team members are left out. Visitors
            are counted once per day, so someone who comes back another day counts again.
            {shown.truncated ? " There were too many visits to include them all." : ""}
          </p>
        </div>
      ) : (
        <output className="block border-t border-border/40 py-10 text-sm text-muted-foreground">
          Loading analytics…
        </output>
      )}
    </section>
  )
}
