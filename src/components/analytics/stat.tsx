import { ArrowDown, ArrowUp } from "lucide-react"
import AnimatedNumber from "@/components/analytics/animated-number"
import { formatPercent } from "@/lib/analytics"

export default function Stat({
  label,
  value,
  previous,
  format,
  lowerIsBetter = false,
  note,
}: {
  label: string
  value: number
  /** The same number for the period before. Left out when there is nothing fair to compare. */
  previous?: number
  format: (value: number) => string
  lowerIsBetter?: boolean
  note?: string
}) {
  const change = previous ? (value - previous) / previous : undefined
  const flat = change !== undefined && Math.abs(change) < 0.005
  const good = change !== undefined && change > 0 !== lowerIsBetter
  const Arrow = change !== undefined && change > 0 ? ArrowUp : ArrowDown

  return (
    <div className="border-t border-border/40 pt-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
        <AnimatedNumber value={value} format={format} />
      </dd>
      <dd className="mt-2 flex min-h-5 flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
        {change === undefined ? (
          note
        ) : flat ? (
          "No change"
        ) : (
          <>
            <span
              className={`inline-flex items-center gap-1 font-medium ${good ? "text-green-800" : "text-red-800"}`}
            >
              <Arrow aria-hidden="true" className="size-3.5" />
              <span className="sr-only">{change > 0 ? "Up" : "Down"}</span>
              {formatPercent(Math.abs(change))}
            </span>
            <span>from {format(previous ?? 0)}</span>
          </>
        )}
      </dd>
    </div>
  )
}
