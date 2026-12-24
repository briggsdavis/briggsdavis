// Each line repeats the one above it, slightly lower and further along, so together they ripple.
const lines = Array.from({ length: 22 }, (_, line) => {
  const points = Array.from({ length: 49 }, (_, step) => {
    const x = step * 34 - 16
    const y =
      40 +
      line * 40 +
      Math.sin(x / 210 + line * 0.22) * 34 +
      Math.sin(x / 95 - line * 0.16) * (6 + line * 0.5)
    return `${x},${y.toFixed(1)}`
  })
  return `M${points.join("L")}`
})

/** Thin wavy lines on a light grey fade, fixed behind the admin. */
export default function AdminBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-linear-to-br from-[#eceef2] via-[#f6f7f9] to-[#e8eaef]"
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="#c3c8d4"
        className="size-full mask-linear-160 mask-linear-from-20% mask-linear-to-95%"
      >
        {lines.map((line) => (
          <path key={line} d={line} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        ))}
      </svg>
    </div>
  )
}
