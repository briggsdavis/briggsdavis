import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { createPortal } from "react-dom"

const holdTime = 350
const edge = 70

type Drag = { id: string; title: string; place?: string; x: number; y: number }

/**
 * Lets whole rows be dragged into a new place: at once with a mouse, after a short hold on a touch
 * screen, where moving right away scrolls. Alt with the up or down arrow does it by keyboard.
 *
 * Any element with a data-drop attribute is a place to drop. Text being edited, marked with
 * data-no-drag, never starts a drag.
 */
export function useDragSort({
  onDrop,
  onStep,
}: {
  onDrop: (id: string, place: string) => void
  onStep: (id: string, direction: -1 | 1) => void
}) {
  const [drag, setDrag] = useState<Drag>()
  const dragging = useRef(false)
  const stop = useRef<() => void>(undefined)

  useEffect(() => {
    // Has to be in place before the touch begins, or the browser scrolls anyway.
    const holdPage = (event: TouchEvent) => {
      if (dragging.current && event.cancelable) event.preventDefault()
    }
    document.addEventListener("touchmove", holdPage, { passive: false })
    return () => {
      document.removeEventListener("touchmove", holdPage)
      stop.current?.()
    }
  }, [])

  function press(event: PointerEvent<HTMLElement>, id: string, title: string) {
    if (event.button !== 0 || !event.isPrimary) return
    if (event.target instanceof Element && event.target.closest("[data-no-drag]")) return

    const touch = event.pointerType !== "mouse"
    const start = { x: event.clientX, y: event.clientY }
    let point = start
    let place: string | undefined
    let frame = 0
    const listeners = new AbortController()
    const { signal } = listeners

    const update = () => {
      const over = document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>("[data-drop]")
      // Between two rows, the last one stays chosen.
      place = over?.dataset.drop ?? place
      setDrag({ id, title, place, ...point })
    }
    const scroll = () => {
      const speed = Math.max(0, point.y - window.innerHeight + edge) - Math.max(0, edge - point.y)
      if (speed) {
        window.scrollBy({ top: speed / 5, behavior: "instant" })
        update()
      }
      frame = requestAnimationFrame(scroll)
    }
    const begin = () => {
      dragging.current = true
      document.documentElement.classList.add("dragging-row")
      window.getSelection()?.removeAllRanges()
      update()
      scroll()
    }
    const hold = touch ? setTimeout(begin, holdTime) : undefined
    const end = () => {
      clearTimeout(hold)
      cancelAnimationFrame(frame)
      listeners.abort()
      dragging.current = false
      document.documentElement.classList.remove("dragging-row")
      setDrag(undefined)
    }
    stop.current?.()
    stop.current = end

    window.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== event.pointerId) return
        point = { x: move.clientX, y: move.clientY }
        if (dragging.current) update()
        else if (Math.hypot(point.x - start.x, point.y - start.y) > 6) {
          if (touch) end()
          else begin()
        }
      },
      { signal },
    )
    window.addEventListener(
      "pointerup",
      (up) => {
        if (up.pointerId !== event.pointerId) return
        const dropped = dragging.current
        end()
        if (!dropped) return
        // Letting go is not a click on whatever is underneath.
        const ignore = (click: MouseEvent) => {
          click.preventDefault()
          click.stopPropagation()
        }
        window.addEventListener("click", ignore, { capture: true })
        setTimeout(() => window.removeEventListener("click", ignore, { capture: true }), 100)
        if (place !== undefined) onDrop(id, place)
      },
      { signal },
    )
    window.addEventListener("pointercancel", end, { signal })
    window.addEventListener("blur", end, { signal })
    window.addEventListener("keydown", (key) => key.key === "Escape" && end(), { signal })
    // Links have their own drag, text its own selection and touch screens a menu on hold.
    for (const type of ["dragstart", "selectstart", ...(touch ? ["contextmenu"] : [])])
      document.addEventListener(type, (own) => own.preventDefault(), { signal })
  }

  function step(event: KeyboardEvent<HTMLElement>, id: string) {
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return
    if (event.target instanceof Element && event.target.closest("[data-no-drag]")) return
    event.preventDefault()
    onStep(id, event.key === "ArrowUp" ? -1 : 1)
    // The moved row can lose focus.
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(`[data-drag="${CSS.escape(id)}"] button`)?.focus(),
    )
  }

  return {
    dragged: drag?.id,
    place: drag?.place,
    rowProps: (id: string, title: string) => ({
      "data-drag": id,
      "aria-keyshortcuts": "Alt+ArrowUp Alt+ArrowDown",
      onPointerDown: (event: PointerEvent<HTMLElement>) => press(event, id, title),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => step(event, id),
    }),
    /** The title that follows the pointer. */
    ghost: drag
      ? createPortal(
          <div
            aria-hidden="true"
            style={{ translate: `${drag.x + 12}px ${drag.y + 12}px` }}
            className="pointer-events-none fixed top-0 left-0 z-50 max-w-64 truncate rounded-lg border border-border/60 bg-white px-4 py-2.5 text-sm font-medium shadow-lg"
          >
            {drag.title}
          </div>,
          document.body,
        )
      : null,
  }
}

/** The line that shows where a dragged row will land. */
export const dropLine = (below: boolean) =>
  below ? "shadow-[inset_0_-2px_0_var(--color-brand)]" : "shadow-[inset_0_2px_0_var(--color-brand)]"
