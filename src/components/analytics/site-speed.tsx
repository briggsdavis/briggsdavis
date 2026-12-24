import {
  Check,
  Gauge,
  Image,
  MousePointerClick,
  Move,
  Server,
  TriangleAlert,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react"
import AnimatedNumber from "@/components/analytics/animated-number"
import CardTitle from "@/components/analytics/card-title"
import { formatPercent, percentile75, type Analytics, type VitalName } from "@/lib/analytics"

export const formatSeconds = (value: number) => `${(value / 1000).toFixed(1)}s`
const formatMilliseconds = (value: number) => `${Math.round(value)}ms`

// The limits are Google's: up to the first is good, past the second is poor.
const metrics: {
  key: VitalName
  Icon: LucideIcon
  label: string
  meaning: string
  limits: [number, number]
  format: (value: number) => string
}[] = [
  {
    key: "lcp",
    Icon: Image,
    label: "Main content shown",
    meaning: "Largest Contentful Paint",
    limits: [2500, 4000],
    format: formatSeconds,
  },
  {
    key: "inp",
    Icon: MousePointerClick,
    label: "Response to clicks",
    meaning: "Interaction to Next Paint",
    limits: [200, 500],
    format: formatMilliseconds,
  },
  {
    key: "cls",
    Icon: Move,
    label: "Layout movement",
    meaning: "Cumulative Layout Shift",
    limits: [0.1, 0.25],
    format: (value) => value.toFixed(2),
  },
  {
    key: "fcp",
    Icon: Zap,
    label: "First content shown",
    meaning: "First Contentful Paint",
    limits: [1800, 3000],
    format: formatSeconds,
  },
  {
    key: "ttfb",
    Icon: Server,
    label: "Server response",
    meaning: "Time to First Byte",
    limits: [800, 1800],
    format: formatMilliseconds,
  },
]

const ratings = [
  { label: "Good", color: "#0aac23", Icon: Check },
  { label: "Needs work", color: "#fbb315", Icon: TriangleAlert },
  { label: "Poor", color: "#dc3c3d", Icon: X },
]
const rate = (value: number, [good, poor]: [number, number]) =>
  value <= good ? 0 : value <= poor ? 1 : 2

export default function SiteSpeed({ vitals }: { vitals: Analytics["vitals"] }) {
  return (
    <section className="admin-card">
      <CardTitle
        Icon={Gauge}
        title="Site speed"
        description="Measured in real visitors’ browsers. Three out of four visits were at least this fast."
      />

      <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map(({ key, Icon, label, meaning, limits, format }) => {
          const values = vitals[key]
          const value = percentile75(values)
          const rating = value === undefined ? undefined : ratings[rate(value, limits)]
          const parts = ratings.map((item, index) => ({
            ...item,
            share:
              values.filter((sample) => rate(sample, limits) === index).length /
              Math.max(1, values.length),
          }))

          return (
            <li key={key} className="border-t border-border/40 pt-4">
              <h3 className="flex items-center gap-2 text-sm">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-brand" />
                {label}
              </h3>
              <p className="text-xs text-muted-foreground">{meaning}</p>
              {value === undefined || !rating ? (
                <p className="mt-3 text-sm text-muted-foreground">Not measured yet.</p>
              ) : (
                <>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">
                    <AnimatedNumber value={value} format={format} />
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm">
                    <rating.Icon
                      aria-hidden="true"
                      className="size-4"
                      style={{ color: rating.color }}
                    />
                    {rating.label}
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-3 flex h-2 origin-left animate-chart-grow gap-0.5 overflow-hidden rounded-full"
                  >
                    {parts.map((part) =>
                      part.share ? (
                        <span
                          key={part.label}
                          style={{ width: `${part.share * 100}%`, background: part.color }}
                        />
                      ) : null,
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {parts
                      .filter((part) => part.share >= 0.005)
                      .map((part) => `${formatPercent(part.share)} ${part.label.toLowerCase()}`)
                      .join(", ")}
                  </p>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
