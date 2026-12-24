import { ArrowDown, ArrowUp, GripVertical } from "lucide-react"
import { useState, type ReactNode } from "react"
import { iconButton } from "@/lib/button-class"

/** A list that can be reordered by dragging the handle or with the arrow buttons. */
export default function SortableList<Item>({
  items,
  getId,
  getTitle,
  onMove,
  joined = false,
  children,
}: {
  items: Item[]
  getId: (item: Item) => string
  getTitle: (item: Item) => string
  onMove: (item: Item, to: number) => void
  /** Whether items share a card, with lines between them, instead of having one each. */
  joined?: boolean
  children: (item: Item) => ReactNode
}) {
  const [dragged, setDragged] = useState<string>()
  const [target, setTarget] = useState<number>()
  const draggedIndex = items.findIndex((item) => getId(item) === dragged)

  function endDrag() {
    setDragged(undefined)
    setTarget(undefined)
  }

  return (
    <ul className={`grid grid-cols-1 ${joined ? "divide-y divide-border/40" : "gap-6"}`}>
      {items.map((item, index) => {
        const id = getId(item)
        const title = getTitle(item)
        const targeted = draggedIndex !== -1 && target === index && index !== draggedIndex

        return (
          // The arrow buttons do the same job for keyboard and touch.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <li
            key={id}
            onDragOver={(event) => {
              if (draggedIndex === -1) return
              event.preventDefault()
              setTarget(index)
            }}
            onDrop={(event) => {
              if (draggedIndex === -1) return
              event.preventDefault()
              if (index !== draggedIndex) onMove(items[draggedIndex], index)
              endDrag()
            }}
            className={`${joined ? "" : "admin-card"} flex animate-admin-enter items-start gap-1 py-5 transition duration-200 sm:gap-2 ${id === dragged ? "opacity-40" : ""} ${targeted ? (index > draggedIndex ? "shadow-[inset_0_-2px_0_black]" : "shadow-[inset_0_2px_0_black]") : ""}`}
          >
            <span
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move"
                event.dataTransfer.setData("text/plain", title)
                const row = event.currentTarget.closest("li")
                if (row) event.dataTransfer.setDragImage(row, 12, 24)
                setDragged(id)
              }}
              onDragEnd={endDrag}
              title="Drag to reorder"
              className="flex h-11 w-6 shrink-0 cursor-grab items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
            >
              <GripVertical aria-hidden="true" className="size-4" />
            </span>

            <div className="min-w-0 flex-1">{children(item)}</div>

            <div className="flex shrink-0 flex-col sm:flex-row">
              <button
                type="button"
                onClick={() => onMove(item, index - 1)}
                disabled={index === 0}
                aria-label={`Move ${title} up`}
                className={iconButton}
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onMove(item, index + 1)}
                disabled={index === items.length - 1}
                aria-label={`Move ${title} down`}
                className={iconButton}
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
