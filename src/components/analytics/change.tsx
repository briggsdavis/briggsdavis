import { ArrowDown, ArrowUp } from "lucide-react"
import { formatPercent } from "@/lib/analytics"

/** How a number moved since the period before. */
export default function Change({
  value,
  previous,
  lowerIsBetter = false,
}: {
  value: number
  previous: number
  lowerIsBetter?: boolean
}) {
  const change = (value - previous) / previous
  if (Math.abs(change) < 0.005) return <span>No change</span>
  const good = change > 0 !== lowerIsBetter
  const Arrow = change > 0 ? ArrowUp : ArrowDown

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium ${good ? "text-emerald-700" : "text-red-600"}`}
    >
      <Arrow aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{change > 0 ? "Up" : "Down"}</span>
      {formatPercent(Math.abs(change))}
    </span>
  )
}
