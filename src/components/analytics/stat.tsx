import AnimatedNumber from "@/components/analytics/animated-number"
import Change from "@/components/analytics/change"

export default function Stat({
  label,
  value,
  previous,
  format,
  note,
}: {
  label: string
  value: number
  /** The same number for the period before. Left out when there is nothing fair to compare. */
  previous?: number
  format: (value: number) => string
  note?: string
}) {
  return (
    <div className="admin-card">
      <dt className="text-sm text-muted-foreground">{label}</dt>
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
