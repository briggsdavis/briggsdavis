import { CalendarClock } from "lucide-react"
import { useState } from "react"
import CardTitle from "@/components/analytics/card-title"
import { busyHours, formatCount, type Day } from "@/lib/analytics"

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const ramp = ["#e0e3ff", "#c3c8ff", "#a0a5fd", "#7c7ffa", "#5b5bf6", "#4338ca", "#2e2a7f"]
const hourLabel = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`
const views = (value: number) => `${formatCount(value)} page ${value === 1 ? "view" : "views"}`

export default function BusyHours({ days }: { days: Day[] }) {
  const [active, setActive] = useState<{ weekday: number; hour: number }>()
  const grid = busyHours(days)
  const max = Math.max(...grid.flat())
  const weekday = active?.weekday ?? grid.findIndex((row) => row.includes(max))
  const hour = active?.hour ?? grid[weekday].indexOf(max)

  return (
    <section className="admin-card">
      <CardTitle
        Icon={CalendarClock}
        title="When people visit"
        description={
          max === 0
            ? "Page views by weekday and hour, in your time zone."
            : `${active ? "" : "Busiest: "}${weekdays[weekday]} at ${hourLabel(hour)}, ${views(grid[weekday][hour])}. In your time zone.`
        }
      />

      <table
        className="mt-4 w-full table-fixed border-separate border-spacing-0.5 text-xs"
        onPointerLeave={() => setActive(undefined)}
      >
        <thead className="text-muted-foreground">
          <tr>
            <th scope="col" className="w-9">
              <span className="sr-only">Weekday</span>
            </th>
            {[0, 6, 12, 18].map((start) => (
              <th key={start} scope="colgroup" colSpan={6} className="pb-1 text-left font-normal">
                {hourLabel(start)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, day) => (
            <tr key={weekdays[day]}>
              <th scope="row" className="text-left font-normal text-muted-foreground">
                {weekdays[day]}
              </th>
              {row.map((value, column) => (
                <td
                  // Hours never move.
                  // oxlint-disable-next-line react/no-array-index-key
                  key={column}
                  onPointerEnter={() => setActive({ weekday: day, hour: column })}
                  className={`h-6 animate-chart-fade rounded-xs p-0 transition-shadow ${active?.weekday === day && active.hour === column ? "shadow-[0_0_0_2px_black]" : ""}`}
                  style={{
                    background:
                      value === 0
                        ? "hsl(var(--card))"
                        : ramp[Math.ceil((value / max) * ramp.length) - 1],
                    animationDelay: `${(day + column) * 18}ms`,
                  }}
                >
                  <span className="sr-only">
                    {hourLabel(column)}, {views(value)}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div
        aria-hidden="true"
        className="mt-3 flex items-center gap-1 text-xs text-muted-foreground"
      >
        <span className="mr-1">Fewer</span>
        {ramp.map((color) => (
          <span key={color} className="h-2 w-5 rounded-xs" style={{ background: color }} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </section>
  )
}
