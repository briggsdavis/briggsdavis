import { useState, type ReactNode } from "react"

// Content stays mounted, so closing animates too. While closed it is hidden from keyboard and
// screen readers. The padding keeps focus rings from being clipped.
export default function Collapse({
  id,
  open,
  spill = false,
  children,
}: {
  id?: string
  open: boolean
  /** Whether content may reach outside once it is fully open. */
  spill?: boolean
  children: ReactNode
}) {
  const [settled, setSettled] = useState(open)
  if (!open && settled) setSettled(false)

  return (
    <div
      id={id}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === "grid-template-rows")
          setSettled(open)
      }}
      className={`-mx-1 grid transition-[grid-template-rows,opacity,visibility] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${open ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}
    >
      <div className={`min-h-0 min-w-0 px-1 ${spill && settled ? "" : "overflow-hidden"}`}>
        {children}
      </div>
    </div>
  )
}
