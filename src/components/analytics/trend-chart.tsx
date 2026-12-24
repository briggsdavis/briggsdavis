import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import Collapse from "@/components/collapse"
import { formatCount, type Point } from "@/lib/analytics"
import { quietButton } from "@/lib/button-class"

const height = 280
const margin = { top: 12, right: 12, bottom: 28, left: 44 }
const series = [
  { key: "views", label: "Page views", color: "#5b5bf6" },
  { key: "visitors", label: "Visitors", color: "#ff7a1a" },
] as const

// The smallest of 1, 2, 5, 10, 20… that covers the data in at most four steps.
function axisStep(max: number) {
  for (let power = 1; ; power *= 10)
    for (const factor of [1, 2, 5]) if (factor * power * 4 >= max) return factor * power
}

export default function TrendChart({ points }: { points: Point[] }) {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number>()
  const [table, setTable] = useState(false)
  const shown = series.filter(({ key }) => points.some((point) => point[key] !== undefined))

  useEffect(() => {
    if (!frame.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [])

  const max = Math.max(1, ...points.flatMap(({ views, visitors }) => [views, visitors ?? 0]))
  const step = axisStep(max)
  const ticks = Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
  const top = ticks[ticks.length - 1]
  const plotWidth = Math.max(0, width - margin.left - margin.right)
  const plotHeight = height - margin.top - margin.bottom
  const x = (index: number) =>
    margin.left + (points.length > 1 ? (index / (points.length - 1)) * plotWidth : plotWidth / 2)
  const y = (value: number) => margin.top + plotHeight * (1 - value / top)
  const baseline = y(0)

  const labelCount = Math.max(2, Math.floor(plotWidth / 90))
  const labelEvery = Math.max(1, Math.ceil(points.length / labelCount))
  const current = active === undefined ? undefined : points[active]

  const pathFor = (key: "views" | "visitors") =>
    points.map((point, index) => `${index ? "L" : "M"}${x(index)},${y(point[key] ?? 0)}`).join("")

  function follow(event: PointerEvent<SVGSVGElement>) {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left - margin.left
    const index = Math.round((left / Math.max(1, plotWidth)) * (points.length - 1))
    setActive(Math.min(points.length - 1, Math.max(0, index)))
  }

  function onKeyDown(event: KeyboardEvent) {
    const move = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (!move) return
    event.preventDefault()
    setActive((index = move > 0 ? -1 : points.length) =>
      Math.min(points.length - 1, Math.max(0, index + move)),
    )
  }

  return (
    <div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {shown.length > 1
          ? shown.map(({ key, label, color }) => (
              <span key={key} className="flex items-center gap-2">
                <span className="h-0.5 w-4 rounded-full" style={{ background: color }} />
                {label}
              </span>
            ))
          : null}
        <button
          type="button"
          aria-expanded={table}
          aria-controls="trend-table"
          onClick={() => setTable((open) => !open)}
          className={`${quietButton} -mr-4 ml-auto text-muted-foreground`}
        >
          {table ? "Hide table" : "Show table"}
        </button>
      </div>

      <div ref={frame} className="relative" style={{ height }}>
        {width > 0 ? (
          // The arrow keys move between points, as the pointer does.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <svg
            width={width}
            height={height}
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
            role="img"
            aria-label={`${shown.map(({ label }) => label).join(" and ")} from ${points[0].label} to ${points[points.length - 1].label}. Use the arrow keys to read each point, or show the table.`}
            onPointerMove={follow}
            onPointerDown={follow}
            onPointerLeave={() => setActive(undefined)}
            onKeyDown={onKeyDown}
            onBlur={() => setActive(undefined)}
            className="block touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={margin.left}
                  x2={width - margin.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-muted"
                />
                <text
                  x={margin.left - 10}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-xs tabular-nums"
                >
                  {formatCount(tick)}
                </text>
              </g>
            ))}
            {points.map((point, index) =>
              // Counted from the newest point, which always has a label.
              (points.length - 1 - index) % labelEvery === 0 &&
              (index === 0 || x(index) - margin.left > 40) ? (
                <text
                  key={point.label}
                  x={x(index)}
                  y={height - 6}
                  textAnchor={
                    index === points.length - 1 && index > 0
                      ? "end"
                      : index === 0 && points.length > 1
                        ? "start"
                        : "middle"
                  }
                  className="fill-muted-foreground text-xs"
                >
                  {point.label.split(" to ")[0]}
                </text>
              ) : null,
            )}

            <path
              d={`${pathFor("views")}L${x(points.length - 1)},${baseline}L${x(0)},${baseline}Z`}
              fill={series[0].color}
              fillOpacity={0.1}
              className="animate-chart-fade [animation-delay:500ms]"
            />
            {shown.toReversed().map(({ key, color }) => (
              <path
                key={key}
                d={pathFor(key)}
                pathLength={1}
                strokeDasharray={1}
                fill="none"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="animate-chart-draw"
              />
            ))}
            {points.length === 1
              ? shown.map(({ key, color }) => (
                  <circle key={key} cx={x(0)} cy={y(points[0][key] ?? 0)} r={4} fill={color} />
                ))
              : null}

            {active !== undefined && current ? (
              <g>
                <line
                  x1={x(active)}
                  x2={x(active)}
                  y1={margin.top}
                  y2={baseline}
                  className="stroke-muted-foreground"
                />
                {shown.map(({ key, color }) => (
                  <circle
                    key={key}
                    cx={x(active)}
                    cy={y(current[key] ?? 0)}
                    r={5}
                    fill={color}
                    stroke="hsl(var(--surface))"
                    strokeWidth={2}
                  />
                ))}
              </g>
            ) : null}
          </svg>
        ) : null}

        {active !== undefined && current ? (
          <output
            className={`pointer-events-none absolute top-2 rounded-lg bg-white px-3 py-2 text-sm whitespace-nowrap shadow-lg ${x(active) > width / 2 ? "-translate-x-full" : ""}`}
            style={{ left: x(active) + (x(active) > width / 2 ? -12 : 12) }}
          >
            <p className="text-muted-foreground">{current.label}</p>
            {shown.map(({ key, label, color }) => (
              <p key={key} className="mt-1 flex items-center gap-2">
                <span className="h-0.5 w-3 rounded-full" style={{ background: color }} />
                <span className="font-medium tabular-nums">{formatCount(current[key] ?? 0)}</span>
                <span className="text-muted-foreground">{label.toLowerCase()}</span>
              </p>
            ))}
          </output>
        ) : null}
      </div>

      <Collapse id="trend-table" open={table}>
        <div className="mt-6 max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-[hsl(var(--surface))] text-left text-muted-foreground">
              <tr>
                <th className="py-2 font-normal">When</th>
                {shown.map(({ key, label }) => (
                  <th key={key} className="py-2 pl-4 text-right font-normal">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {points.toReversed().map((point) => (
                <tr key={point.label}>
                  <td className="py-2">{point.label}</td>
                  {shown.map(({ key }) => (
                    <td key={key} className="py-2 pl-4 text-right tabular-nums">
                      {formatCount(point[key] ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Collapse>
    </div>
  )
}
