import { useEffect, useRef, useState } from "react"

/** Counts up to its value on first render, and from the old value to the new one after that. */
export default function AnimatedNumber({
  value,
  format,
}: {
  value: number
  format: (value: number) => string
}) {
  const [shown, setShown] = useState(0)
  const latest = useRef(0)

  useEffect(() => {
    const from = latest.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const duration = still || from === value ? 0 : 900
    let start: number | undefined
    let frame = requestAnimationFrame(function step(time) {
      start ??= time
      const progress = duration ? Math.min(1, (time - start) / duration) : 1
      latest.current = progress === 1 ? value : from + (value - from) * (1 - (1 - progress) ** 4)
      setShown(latest.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])

  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
