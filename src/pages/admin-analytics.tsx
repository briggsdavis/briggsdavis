import {
  AppWindow,
  ChartSpline,
  Compass,
  Cpu,
  DoorOpen,
  Eye,
  FileText,
  Files,
  Hourglass,
  Inbox,
  Link2,
  LogIn,
  MapPin,
  Megaphone,
  MousePointerClick,
  MonitorSmartphone,
  Repeat,
  Send,
  Timer,
  Users,
} from "lucide-react"
import { useState } from "react"
import AnimatedNumber from "@/components/analytics/animated-number"
import BarTable, { type Column } from "@/components/analytics/bar-table"
import BusyHours from "@/components/analytics/busy-hours"
import CardTitle from "@/components/analytics/card-title"
import Change from "@/components/analytics/change"
import PieTable from "@/components/analytics/pie-table"
import { countryIcon, rowIcon } from "@/components/analytics/row-icons"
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
const sourceColumns = [viewsColumn, inquiriesColumn]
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
const byValue = ({ value }: { value: number }) => value

const regions = new Intl.DisplayNames("en", { type: "region", fallback: "code" })
const countryName = (code: string) => (code ? (regions.of(code) ?? code) : "Unknown")
const pageName = (path: string) => (path === "/" ? "Home" : path)

function Dashboard({ data, firstDay }: { data: Analytics; firstDay: string | null }) {
  const { totals, previous, range } = data
  const comparable = firstDay !== null && firstDay <= data.previousFrom
  // Part of today against all of yesterday would always look like a drop.
  const before = (value: number) => (comparable && range > 1 ? value : undefined)
  const yesterday = (value: number) =>
    comparable && range === 1 ? `${formatCount(value)} yesterday` : undefined
  const time = ratio(totals.seconds, totals.visits)
  const timeBefore = before(ratio(previous.seconds, previous.visits))
  const habits = [
    {
      label: "Pages per visit",
      Icon: Files,
      format: formatDecimal,
      of: (t: Totals) => ratio(t.views, t.visits),
    },
    {
      label: "Visits per visitor in a day",
      Icon: Repeat,
      format: formatDecimal,
      of: (t: Totals) => ratio(t.visits, t.visitors),
    },
    {
      label: "Left after one page",
      Icon: DoorOpen,
      format: formatPercent,
      of: (t: Totals) => ratio(t.bounces, t.visits),
      lowerIsBetter: true,
    },
    {
      label: "Sent an inquiry",
      Icon: Send,
      format: formatPercent,
      of: (t: Totals) => ratio(t.inquiries, t.visits),
    },
  ]
  const slowest = data.pages
    .flatMap(({ name, lcp }) => {
      const value = percentile75(lcp)
      return value === undefined ? [] : [{ name, value }]
    })
    .toSorted((a, b) => b.value - a.value)

  return (
    <div className="grid grid-cols-1 gap-6">
      <dl className="grid grid-cols-2 gap-6 xl:grid-cols-4">
        {(
          [
            ["Page views", "views", Eye, "bg-indigo-100 text-indigo-600"],
            ["Visitors", "visitors", Users, "bg-orange-100 text-orange-600"],
            ["Visits", "visits", MousePointerClick, "bg-sky-100 text-sky-600"],
            ["Inquiries", "inquiries", Inbox, "bg-emerald-100 text-emerald-600"],
          ] as const
        ).map(([label, key, Icon, tint]) => (
          <Stat
            key={key}
            label={label}
            Icon={Icon}
            tint={tint}
            value={totals[key]}
            previous={before(previous[key])}
            format={formatCount}
            note={yesterday(previous[key])}
          />
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="admin-card xl:col-span-2">
          <div className="mb-4">
            <CardTitle Icon={ChartSpline} title="Traffic" />
          </div>
          <TrendChart points={trend(data, firstDay)} />
        </section>

        <section className="admin-card flex flex-col">
          <CardTitle
            Icon={Timer}
            title="Time per visit"
            description="How long people keep the site in view."
          />
          <p className="mt-6 text-5xl font-semibold tracking-tight">
            <AnimatedNumber value={time} format={formatDuration} />
          </p>
          <p className="mt-2 flex min-h-5 items-center gap-1.5 text-sm text-muted-foreground">
            {timeBefore ? (
              <>
                <Change value={time} previous={timeBefore} />
                from {formatDuration(timeBefore)}
              </>
            ) : null}
          </p>
          <dl className="mt-auto divide-y divide-border/40 pt-6 text-sm">
            {habits.map(({ label, Icon, format, of, lowerIsBetter }) => {
              const value = of(totals)
              const past = before(of(previous))
              return (
                <div key={label} className="flex items-center justify-between gap-4 py-3">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </dt>
                  <dd className="flex items-center gap-3 font-medium">
                    {past ? (
                      <span className="font-normal text-muted-foreground">
                        <Change value={value} previous={past} lowerIsBetter={lowerIsBetter} />
                      </span>
                    ) : null}
                    {format(value)}
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <PieTable
          Icon={Compass}
          title="How people find you"
          description="Share of page views by channel."
          nameLabel="Channel"
          rows={data.channels}
          icon={rowIcon}
          columns={sourceColumns}
        />
        <PieTable
          Icon={Link2}
          title="Sources"
          description="Share of page views by the exact site or app."
          nameLabel="Source"
          rows={data.sources}
          columns={sourceColumns}
        />
        <PieTable
          Icon={FileText}
          title="Pages visited"
          description="Share of page views by page."
          nameLabel="Page"
          rows={data.pages}
          columns={pageColumns}
          format={pageName}
        />
        <PieTable
          Icon={LogIn}
          title="First page of a visit"
          description="Share of page views by where the visit began."
          nameLabel="Page"
          rows={data.landings}
          columns={sourceColumns}
          format={pageName}
        />
        <BarTable
          Icon={Megaphone}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <BarTable
          Icon={Hourglass}
          title="Slowest pages"
          description="Time until the main content is shown."
          nameLabel="Page"
          rows={slowest}
          size={byValue}
          columns={speedColumns}
          format={pageName}
        />
        <BarTable
          Icon={MapPin}
          title="Countries"
          nameLabel="Country"
          rows={data.countries}
          icon={countryIcon}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
          format={countryName}
        />
        <BarTable
          Icon={MonitorSmartphone}
          title="Devices"
          nameLabel="Device"
          rows={data.devices}
          icon={rowIcon}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
        />
        <BarTable
          Icon={AppWindow}
          title="Browsers"
          nameLabel="Browser"
          rows={data.browsers}
          size={byViews}
          columns={[viewsColumn, visitsColumn]}
        />
        <BarTable
          Icon={Cpu}
          title="Operating systems"
          nameLabel="System"
          rows={data.systems}
          icon={rowIcon}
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

      <div className="admin-card mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Analytics</h1>
          <p className="mt-1.5 flex min-h-5 items-center gap-2 text-sm text-muted-foreground">
            {overview ? (
              <>
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${overview.active ? "animate-pulse bg-emerald-500" : "bg-muted"}`}
                />
                {overview.active === 1 ? "1 visitor" : `${formatCount(overview.active)} visitors`}{" "}
                in the last 5 minutes.{" "}
                {overview.firstDay
                  ? `Counting since ${formatDay(overview.firstDay)}.`
                  : "Counting starts with the next visit."}
              </>
            ) : null}
          </p>
        </div>

        <fieldset className="flex max-w-full flex-wrap gap-1 rounded-3xl bg-secondary p-1 text-sm">
          <legend className="sr-only">Period</legend>
          {ranges.map(({ days, label }) => (
            <button
              key={days}
              type="button"
              aria-pressed={range === days}
              onClick={() => setRange(days)}
              className={`min-h-9 cursor-pointer rounded-full px-4 font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 ${range === days ? "bg-brand text-white shadow-sm" : "text-foreground/75 hover:bg-white hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </fieldset>
      </div>

      {shown && overview ? (
        <div
          aria-busy={loading}
          className={`transition-opacity duration-300 ${loading ? "opacity-50" : ""}`}
        >
          {/* A new key per period replays the entrance animations. */}
          {overview.firstDay && shown.days[0].day < overview.firstDay ? (
            <p className="admin-card mb-6 text-sm">
              Counting began on {formatDay(overview.firstDay)}. Visits before that were never
              recorded, so this period only shows what came after.
            </p>
          ) : null}
          <div key={shown.range} className="animate-admin-enter">
            <Dashboard data={shown} firstDay={overview.firstDay} />
          </div>
          <p className="mt-6 max-w-prose px-1 text-sm text-muted-foreground">
            Only the public site counts, never the studio. Known bots and logged-in team members are
            left out. Days start at midnight UTC. Visitors are counted once per day, so someone who
            comes back another day counts again.
            {shown.truncated ? " There were too many visits to include them all." : ""}
          </p>
        </div>
      ) : (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading analytics…
        </output>
      )}
    </section>
  )
}
