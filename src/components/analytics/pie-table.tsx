import { useId, useState } from "react"
import type { Column } from "@/components/analytics/bar-table"
import { formatCount, formatPercent } from "@/lib/analytics"
import { quietButton } from "@/lib/button-class"

// Ordered so that neighbours stay distinct for colour-blind readers.
const colors = ["#e5763f", "#257de0", "#f2a600", "#008a17", "#ee7fac", "#6a4ce2", "#00b894"]
const otherColor = "#b5b0a3"

const point = (share: number) => {
  const angle = share * 2 * Math.PI - Math.PI / 2
  return `${100 + 98 * Math.cos(angle)},${100 + 98 * Math.sin(angle)}`
}

function Name({ color, children }: { color: string; children: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-xs"
        style={{ background: color }}
      />
      <span className="truncate" title={children}>
        {children}
      </span>
    </span>
  )
}

/** Shares of page views as a pie, with a table that names every slice. */
export default function PieTable<Row extends { name: string; views: number }>({
  title,
  description,
  nameLabel,
  rows,
  columns,
  format = (name) => name,
}: {
  title: string
  description: string
  nameLabel: string
  /** Most viewed first. */
  rows: Row[]
  /** The first one shows the views. */
  columns: Column<Row>[]
  format?: (name: string) => string
}) {
  const mask = useId()
  const [all, setAll] = useState(false)
  const [active, setActive] = useState<number>()
  const total = rows.reduce((sum, { views }) => sum + views, 0)
  // A lone leftover gets its own colour rather than being called "other".
  const named = rows.length === colors.length + 1 ? rows.length : colors.length
  // Three columns leave no room for names on a phone, so only the views stay.
  const columnClass = (index: number) =>
    index > 0 && columns.length > 2 ? "hidden @md:table-cell" : ""
  const colorOf = (index: number) => colors[index] ?? otherColor
  const sliceOf = (index: number) => Math.min(index, named)

  const slices = rows.slice(0, named).map(({ name, views }) => ({ name: format(name), views }))
  const rest = rows.slice(named).reduce((sum, { views }) => sum + views, 0)
  if (rest) slices.push({ name: "All others", views: rest })
  const ends: number[] = []
  for (const { views } of slices) ends.push((ends.at(-1) ?? 0) + views / total)

  return (
    <section className="admin-card">
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>

      {total === 0 ? (
        <p className="mt-4 border-t border-border/40 py-6 text-sm text-muted-foreground">
          Nothing counted yet.
        </p>
      ) : (
        <div className="@container">
          <div className="mt-5 flex flex-col items-center gap-6 @2xl:flex-row @2xl:items-start">
            <svg
              viewBox="0 0 200 200"
              aria-hidden="true"
              className="w-52 shrink-0"
              onPointerLeave={() => setActive(undefined)}
            >
              <mask id={mask}>
                {/* A ring as thick as the pie, drawn clockwise from the top. */}
                <circle
                  cx={100}
                  cy={100}
                  r={50}
                  fill="none"
                  stroke="white"
                  strokeWidth={100}
                  pathLength={1}
                  strokeDasharray={1}
                  transform="rotate(-90 100 100)"
                  className="animate-chart-draw"
                />
              </mask>
              <g mask={`url(#${mask})`}>
                {slices.map(({ name, views }, index) => {
                  const start = index ? ends[index - 1] : 0
                  const share = views / total
                  const middle = (start + share / 2) * 2 * Math.PI - Math.PI / 2

                  return (
                    <g
                      key={name}
                      onPointerEnter={() => setActive(index)}
                      className={`transition-opacity duration-200 ${active === undefined || active === index ? "" : "opacity-30"}`}
                    >
                      {share === 1 ? (
                        <circle cx={100} cy={100} r={98} fill={colorOf(index)} />
                      ) : (
                        <path
                          d={`M100,100L${point(start)}A98,98 0 ${share > 0.5 ? 1 : 0} 1 ${point(ends[index])}Z`}
                          fill={colorOf(index)}
                          stroke="hsl(var(--surface))"
                          strokeWidth={2}
                          strokeLinejoin="round"
                        />
                      )}
                      {share >= 0.1 ? (
                        <text
                          x={100 + (share === 1 ? 0 : 64 * Math.cos(middle))}
                          y={100 + (share === 1 ? 0 : 64 * Math.sin(middle))}
                          dy="0.35em"
                          textAnchor="middle"
                          className="pointer-events-none fill-black text-[13px] font-semibold"
                        >
                          {formatPercent(share)}
                        </text>
                      ) : null}
                    </g>
                  )
                })}
              </g>
            </svg>

            <div className="w-full min-w-0 flex-1">
              <table className="w-full table-fixed text-sm">
                <thead className="text-muted-foreground">
                  <tr className="border-b border-border/40">
                    <th scope="col" className="pb-2 text-left font-normal">
                      {nameLabel}
                    </th>
                    <th scope="col" className="w-14 pb-2 pl-2 text-right font-normal">
                      Share
                    </th>
                    {columns.map(({ label }, column) => (
                      <th
                        key={label}
                        scope="col"
                        className={`w-17 pb-2 pl-2 text-right font-normal ${columnClass(column)}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody onPointerLeave={() => setActive(undefined)}>
                  {(all ? rows : rows.slice(0, named)).map((row, index) => (
                    <tr
                      key={row.name}
                      onPointerEnter={() => setActive(sliceOf(index))}
                      className={`transition-colors duration-200 ${active === sliceOf(index) ? "bg-secondary" : ""}`}
                    >
                      <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                        <Name color={colorOf(index)}>{format(row.name)}</Name>
                      </th>
                      <td className="py-1.5 pl-2 text-right font-medium tabular-nums">
                        {formatPercent(row.views / total)}
                      </td>
                      {columns.map(({ label, value }, column) => (
                        <td
                          key={label}
                          className={`py-1.5 pl-2 text-right tabular-nums ${columnClass(column)}`}
                        >
                          {value(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {rest && !all ? (
                    <tr
                      onPointerEnter={() => setActive(named)}
                      className={`transition-colors duration-200 ${active === named ? "bg-secondary" : ""}`}
                    >
                      <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                        <Name color={otherColor}>All others</Name>
                      </th>
                      <td className="py-1.5 pl-2 text-right font-medium tabular-nums">
                        {formatPercent(rest / total)}
                      </td>
                      {columns.map(({ label }, column) => (
                        <td
                          key={label}
                          className={`py-1.5 pl-2 text-right tabular-nums ${columnClass(column)}`}
                        >
                          {column === 0 ? formatCount(rest) : "–"}
                        </td>
                      ))}
                    </tr>
                  ) : null}
                </tbody>
              </table>
              {rows.length > named ? (
                <button
                  type="button"
                  aria-expanded={all}
                  onClick={() => setAll((open) => !open)}
                  className={`${quietButton} -ml-4 text-muted-foreground`}
                >
                  {all ? "Show fewer" : `Show all ${rows.length}`}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
