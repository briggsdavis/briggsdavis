import type { LucideIcon } from "lucide-react"

// Every line counts as one unit long, so the hover animation can draw any icon.
function measure(svg: SVGSVGElement | null) {
  for (const line of svg?.children ?? []) line.setAttribute("pathLength", "1")
}

/** An icon that redraws itself while its .admin-nav-item is hovered or focused. */
export default function NavIcon({
  Icon,
  className = "",
}: {
  Icon: LucideIcon
  className?: string
}) {
  return (
    <Icon
      ref={measure}
      aria-hidden="true"
      className={`admin-nav-icon size-4.5 shrink-0 ${className}`}
    />
  )
}
