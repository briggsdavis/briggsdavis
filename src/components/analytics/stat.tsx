import type { LucideIcon } from "lucide-react"
import AnimatedNumber from "@/components/analytics/animated-number"
import Change from "@/components/analytics/change"

export default function Stat({
  label,
  value,
  previous,
  format,
  note,
  Icon,
  tint,
}: {
  label: string
  value: number
  /** The same number for the period before. Left out when there is nothing fair to compare. */
  previous?: number
  format: (value: number) => string
  note?: string
  Icon: LucideIcon
  /** Classes for the icon's tile. */
  tint: string
}) {
  return (
    <div className="admin-card">
      <dt className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        {label}
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${tint}`}>
          <Icon aria-hidden="true" className="size-4.5" />
        </span>
      </dt>
      <dd className="mt-1.5 text-3xl font-semibold tracking-tight">
        <AnimatedNumber value={value} format={format} />
      </dd>
      <dd className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
        {previous ? (
          <>
            <Change value={value} previous={previous} />
            <span>from {format(previous)}</span>
          </>
        ) : (
          note
        )}
      </dd>
    </div>
  )
}
