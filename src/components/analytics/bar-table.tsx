import type { LucideIcon } from "lucide-react"
import { useState, type ReactNode } from "react"
import CardTitle from "@/components/analytics/card-title"
import { quietButton } from "@/lib/button-class"

export type Column<Row> = { label: string; value: (row: Row) => string }

const initialRows = 7
const asIs = (name: string) => name

/** A table whose rows carry a bar, so it reads as a ranked bar chart. */
export default function BarTable<Row extends { name: string }>({
  Icon,
  title,
  description,
  nameLabel,
  rows,
  size,
  columns,
  format = asIs,
  icon,
  empty = "Nothing counted yet.",
}: {
  Icon: LucideIcon
  title: string
  description?: string
  nameLabel: string
  rows: Row[]
  /** What the bar shows. */
  size: (row: Row) => number
  columns: Column<Row>[]
  format?: (name: string) => string
  /** Shown before the name. */
  icon?: (name: string) => ReactNode
  empty?: string
}) {
  const [all, setAll] = useState(false)
  const max = Math.max(1, ...rows.map(size))
  const shown = all ? rows : rows.slice(0, initialRows)

  return (
    <section className="admin-card">
      <CardTitle Icon={Icon} title={title} description={description} />

      {rows.length === 0 ? (
        <p className="mt-4 border-t border-border/40 py-6 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <table className="mt-3 w-full table-fixed text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b border-border/40">
              <th scope="col" className="py-2 text-left font-normal">
                {nameLabel}
              </th>
              {columns.map(({ label }) => (
                <th
                  key={label}
                  scope="col"
                  className="w-16 py-2 pl-2 text-right font-normal sm:w-20"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={row.name} className="group">
                <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                  <span className="flex items-center gap-2">
                    {icon ? <span className="shrink-0">{icon(row.name)}</span> : null}
                    <span className="truncate" title={format(row.name)}>
                      {format(row.name)}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 block h-2 origin-left animate-chart-grow rounded-r bg-brand transition-colors duration-200 group-hover:bg-[#4338ca]"
                    style={{
                      width: `${(size(row) / max) * 100}%`,
                      animationDelay: `${Math.min(index, initialRows) * 60}ms`,
                    }}
                  />
                </th>
                {columns.map(({ label, value }) => (
                  <td key={label} className="py-2.5 pl-2 text-right align-top tabular-nums">
                    {value(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {rows.length > initialRows ? (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((open) => !open)}
          className={`${quietButton} mt-2 -ml-4 text-muted-foreground`}
        >
          {all ? "Show fewer" : `Show all ${rows.length}`}
        </button>
      ) : null}
    </section>
  )
}
