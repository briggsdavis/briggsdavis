import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react"
import { useState, type KeyboardEvent } from "react"
import { inputClass } from "@/lib/input-class"
import type { Step } from "@/lib/ongoing"
import { maxSteps, maxStepTitle } from "../../convex/model/steps"

const iconButton =
  "flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-30"

export default function StepEditor({
  steps,
  onAdd,
  onMove,
  onRemove,
  onToggle,
}: {
  steps: Step[]
  onAdd: (title: string) => boolean | Promise<boolean>
  onMove: (id: string, to: number) => void
  onRemove: (id: string) => void
  onToggle?: (id: string, done: boolean) => void
}) {
  const [draft, setDraft] = useState("")
  const [adding, setAdding] = useState(false)
  const [dragged, setDragged] = useState<string>()
  const [target, setTarget] = useState<string>()
  const draggedIndex = steps.findIndex((step) => step.id === dragged)

  async function add() {
    const title = draft.trim()
    if (!title || adding) return

    setAdding(true)
    if (await onAdd(title)) setDraft("")
    setAdding(false)
  }

  function addOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return
    // The editor can sit inside the new project form, which Enter would submit.
    event.preventDefault()
    void add()
  }

  function endDrag() {
    setDragged(undefined)
    setTarget(undefined)
  }

  return (
    <div>
      <ol className="divide-y divide-border/40 border-y border-border/40">
        {steps.map((step, index) => (
          // The arrow buttons do the same job for keyboard and touch.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <li
            key={step.id}
            onDragOver={(event) => {
              if (!dragged) return
              event.preventDefault()
              setTarget(step.id)
            }}
            onDrop={(event) => {
              event.preventDefault()
              if (dragged && dragged !== step.id) onMove(dragged, index)
              endDrag()
            }}
            className={`flex min-h-12 items-center gap-2 ${step.id === dragged ? "opacity-40" : ""} ${target === step.id && dragged !== step.id ? (index > draggedIndex ? "shadow-[inset_0_-2px_0_black]" : "shadow-[inset_0_2px_0_black]") : ""}`}
          >
            <span
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move"
                event.dataTransfer.setData("text/plain", step.title)
                const row = event.currentTarget.closest("li")
                if (row) event.dataTransfer.setDragImage(row, 12, 24)
                setDragged(step.id)
              }}
              onDragEnd={endDrag}
              title="Drag to reorder"
              className="flex h-10 w-6 shrink-0 cursor-grab items-center justify-center text-muted-foreground"
            >
              <GripVertical aria-hidden="true" className="size-4" />
            </span>

            <label className="flex min-w-0 flex-1 items-center gap-3 py-2 text-sm">
              {onToggle ? (
                <input
                  type="checkbox"
                  checked={step.done}
                  onChange={(event) => onToggle(step.id, event.target.checked)}
                  className="size-4 shrink-0 accent-black"
                />
              ) : (
                <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
              )}
              <span
                className={`min-w-0 wrap-anywhere ${step.done ? "text-muted-foreground line-through" : ""}`}
              >
                {step.title}
              </span>
            </label>

            <div className="flex">
              <button
                type="button"
                onClick={() => onMove(step.id, index - 1)}
                disabled={index === 0}
                aria-label={`Move ${step.title} up`}
                className={iconButton}
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onMove(step.id, index + 1)}
                disabled={index === steps.length - 1}
                aria-label={`Move ${step.title} down`}
                className={iconButton}
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onRemove(step.id)}
                aria-label={`Remove ${step.title}`}
                className={iconButton}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex gap-3">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={addOnEnter}
          maxLength={maxStepTitle}
          placeholder="New step"
          aria-label="New step"
          className={inputClass}
        />
        <button
          type="button"
          onClick={add}
          disabled={adding || !draft.trim() || steps.length >= maxSteps}
          className="shrink-0 rounded-full border border-border/60 px-6 text-sm transition-colors hover:bg-card disabled:opacity-50"
        >
          Add step
        </button>
      </div>
    </div>
  )
}
