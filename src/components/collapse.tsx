import type { ReactNode } from "react"

// Content stays mounted, so closing animates too. While closed it is hidden from keyboard and
// screen readers. The padding keeps focus rings from being clipped.
export default function Collapse({
  id,
  open,
  children,
}: {
  id?: string
  open: boolean
  children: ReactNode
}) {
  return (
    <div
      id={id}
      className={`-mx-1 grid transition-[grid-template-rows,opacity,visibility] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}
    >
      <div className="min-h-0 min-w-0 overflow-hidden px-1">{children}</div>
    </div>
  )
}
