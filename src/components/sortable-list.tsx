import type { ReactNode } from "react"
import { dropLine, useDragSort } from "@/components/drag-sort"

/** A list whose rows can be dragged into a new order. */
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
  function move(id: string, to: (from: number) => number) {
    const from = items.findIndex((item) => getId(item) === id)
    const index = to(from)
    if (from !== -1 && index !== from && index >= 0 && index < items.length)
      onMove(items[from], index)
  }

  const { dragged, place, rowProps, ghost } = useDragSort({
    onDrop: (id, index) => move(id, () => Number(index)),
    onStep: (id, direction) => move(id, (from) => from + direction),
  })
  const draggedIndex = items.findIndex((item) => getId(item) === dragged)

  return (
    <>
      <ul className={`grid grid-cols-1 ${joined ? "divide-y divide-border/40" : "gap-6"}`}>
        {items.map((item, index) => {
          const id = getId(item)
          const targeted = draggedIndex !== -1 && place === String(index) && index !== draggedIndex

          return (
            <li
              key={id}
              data-drop={index}
              {...rowProps(id, getTitle(item))}
              className={`drag-row relative min-w-0 animate-admin-enter py-5 transition duration-200 ${joined ? "" : "admin-card"} ${id === dragged ? "opacity-40" : ""} ${targeted ? dropLine(index > draggedIndex) : ""}`}
            >
              {children(item)}
            </li>
          )
        })}
      </ul>
      {ghost}
    </>
  )
}
