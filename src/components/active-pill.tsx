import { domMax, LazyMotion, MotionConfig } from "motion/react"
import * as m from "motion/react-m"
import { createContext, useContext, useId, type ReactNode } from "react"

const GroupId = createContext("")

/** Loads the animation code. Goes around everything that uses a pill. */
export function PillMotion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig
        reducedMotion="user"
        transition={{ type: "spring", stiffness: 480, damping: 38, mass: 0.9 }}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}

/** Gives the buttons inside one pill to share. */
export function PillGroup({ children }: { children: ReactNode }) {
  const id = useId()
  return <GroupId value={id}>{children}</GroupId>
}

/**
 * The background of the chosen button. It glides over when another button in its group shows it
 * instead. The button needs `relative`, and the group's element `isolate`, so the pill passes
 * behind every label.
 */
export function ActivePill({
  current,
  radius = 999,
  className = "bg-brand",
}: {
  /** What is chosen now. The pill only moves when this changes. */
  current: string | number
  radius?: number
  className?: string
}) {
  return (
    <m.span
      aria-hidden="true"
      layoutId={useContext(GroupId)}
      layoutDependency={current}
      style={{ borderRadius: radius }}
      className={`absolute inset-0 -z-10 ${className}`}
    />
  )
}

/** A row of buttons of which one is chosen. */
export function Segments<Value extends string | number>({
  legend,
  options,
  value,
  onChange,
  className,
  buttonClassName,
  activeClassName = "text-white",
  idleClassName = "text-foreground/75 hover:text-foreground",
  pillClassName = "bg-brand shadow-sm",
}: {
  legend: string
  options: readonly { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
  className: string
  buttonClassName: string
  activeClassName?: string
  idleClassName?: string
  pillClassName?: string
}) {
  return (
    <PillGroup>
      {/* Measured from this element, so the pill ignores the page moving around it. */}
      <m.fieldset layoutRoot className={`isolate ${className}`}>
        <legend className="sr-only">{legend}</legend>
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (!active) onChange(option.value)
              }}
              className={`relative cursor-pointer rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 ${buttonClassName} ${active ? activeClassName : idleClassName}`}
            >
              {active ? <ActivePill current={value} className={pillClassName} /> : null}
              {option.label}
            </button>
          )
        })}
      </m.fieldset>
    </PillGroup>
  )
}
