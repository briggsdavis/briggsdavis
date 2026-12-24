import { useState } from "react"
import { quietButton } from "@/lib/button-class"

export type Column<Row> = { label: string; value: (row: Row) => string }

const initialRows = 7

/** A table whose rows carry a bar, so it reads as a ranked bar chart. */
export default function BarTable<Row extends { name: string }>({
  title,
  description,
  nameLabel,
  rows,
  size,
  columns,
  format = (name) => name,
  empty = "Nothing counted yet.",
}: {
  title: string
  description?: string
  nameLabel: string
  rows: Row[]
  /** What the bar shows. */
  size: (row: Row) => number
  columns: Column<Row>[]
  format?: (name: string) => string
  empty?: string
}) {
  const [all, setAll] = useState(false)
  const max = Math.max(1, ...rows.map(size))
  const shown = all ? rows : rows.slice(0, initialRows)

  return (
    <section className="admin-card">
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}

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
                  <span className="block truncate" title={format(row.name)}>
                    {format(row.name)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1.5 block h-2 origin-left animate-chart-grow rounded-r bg-[#e5763f] transition-colors duration-200 group-hover:bg-[#c25a26]"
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
