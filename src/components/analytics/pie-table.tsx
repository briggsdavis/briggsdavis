import type { LucideIcon } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import type { Column } from "@/components/analytics/bar-table"
import CardTitle from "@/components/analytics/card-title"
import { formatCount, formatPercent } from "@/lib/analytics"
import { quietButton } from "@/lib/button-class"

// Ordered so that neighbours stay distinct for colour-blind readers.
const colors = ["#5b5bf6", "#10b981", "#ff7a1a", "#0ea5e9", "#f43f8e", "#a855f7", "#e5a400"]
const otherColor = "#aab1c0"
const asIs = (name: string) => name

const point = (share: number) => {
  const angle = share * 2 * Math.PI - Math.PI / 2
  return `${100 + 98 * Math.cos(angle)},${100 + 98 * Math.sin(angle)}`
}

function Name({ color, icon, children }: { color: string; icon?: ReactNode; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-xs"
        style={{ background: color }}
      />
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="line-clamp-2 min-w-0 wrap-anywhere" title={children}>
        {children}
      </span>
    </span>
  )
}

/** Shares of page views as a donut, with a table that names every slice. */
export default function PieTable<Row extends { name: string; views: number }>({
  Icon,
  title,
  description,
  nameLabel,
  rows,
  columns,
  format = asIs,
  icon,
}: {
  Icon: LucideIcon
  title: string
  description: string
  nameLabel: string
  /** Most viewed first. */
  rows: Row[]
  /** The first one shows the views. */
  columns: Column<Row>[]
  format?: (name: string) => string
  /** Shown before the name. */
  icon?: (name: string) => ReactNode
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
      <CardTitle Icon={Icon} title={title} description={description} />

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
                {/* The ring that shows, drawn clockwise from the top. */}
                <circle
                  cx={100}
                  cy={100}
                  r={79}
                  fill="none"
                  stroke="white"
                  strokeWidth={42}
                  pathLength={1}
                  // Slightly over a full turn, so the ends meet without a seam.
                  strokeDasharray="1.01 1"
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
                          x={100 + 78 * Math.cos(middle)}
                          y={100 + 78 * Math.sin(middle)}
                          dy="0.35em"
                          textAnchor="middle"
                          className={`pointer-events-none text-[13px] font-semibold ${index === 0 ? "fill-white" : "fill-black"}`}
                        >
                          {formatPercent(share)}
                        </text>
                      ) : null}
                    </g>
                  )
                })}
              </g>
              {/* Covers the slices in the hole, so hovering there highlights nothing. */}
              <circle cx={100} cy={100} r={58} fill="hsl(var(--surface))" />
              <text
                x={100}
                y={104}
                textAnchor="middle"
                className="pointer-events-none fill-foreground text-[26px] font-semibold tracking-tight"
              >
                {formatCount(active === undefined ? total : slices[active].views)}
              </text>
              <text
                x={100}
                y={122}
                textAnchor="middle"
                className="pointer-events-none fill-muted-foreground text-[12px]"
              >
                views
              </text>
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
                      <th scope="row" className="py-1.5 text-left font-normal">
                        <Name color={colorOf(index)} icon={icon?.(row.name)}>
                          {format(row.name)}
                        </Name>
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
                      <th scope="row" className="py-1.5 text-left font-normal">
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
