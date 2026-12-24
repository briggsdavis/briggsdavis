import { ArrowDown, ArrowUp, ChevronDown, GripVertical, X } from "lucide-react"
import { useState, type KeyboardEvent } from "react"
import Collapse from "@/components/collapse"
import StepProgress from "@/components/step-progress"
import { iconButton, secondaryButton } from "@/lib/button-class"
import { inputClass } from "@/lib/input-class"
import { phaseLabels } from "@/lib/ongoing"
import { maxSteps, maxStepTitle, phases, type Phase, type Step } from "../../convex/model/steps"

function AddStep({
  phase,
  full,
  onAdd,
}: {
  phase: Phase
  full: boolean
  onAdd: (title: string, phase: Phase) => boolean | Promise<boolean>
}) {
  const [draft, setDraft] = useState("")
  const [adding, setAdding] = useState(false)

  async function add() {
    const title = draft.trim()
    if (!title || adding || full) return

    setAdding(true)
    if (await onAdd(title, phase)) setDraft("")
    setAdding(false)
  }

  function addOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return
    // The editor can sit inside the new project form, which Enter would submit.
    event.preventDefault()
    void add()
  }

  return (
    <div className="flex items-center gap-3 py-4">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={addOnEnter}
        maxLength={maxStepTitle}
        placeholder="New step"
        aria-label={`New ${phase} step`}
        className={inputClass}
      />
      <button
        type="button"
        onClick={add}
        disabled={adding || !draft.trim() || full}
        className={secondaryButton}
      >
        Add step
      </button>
    </div>
  )
}

type Target = { phase: Phase; index: number }

export default function StepEditor({
  steps,
  onAdd,
  onMove,
  onRemove,
  onToggle,
}: {
  steps: Step[]
  onAdd: (title: string, phase: Phase) => boolean | Promise<boolean>
  onMove: (id: string, phase: Phase, to: number) => void
  onRemove: (id: string) => void
  onToggle?: (id: string, done: boolean) => void
}) {
  const [closed, setClosed] = useState<Phase[]>([])
  const [dragged, setDragged] = useState<string>()
  const [target, setTarget] = useState<Target>()
  const draggedStep = steps.find((step) => step.id === dragged)
  const groups = phases.map((phase) => steps.filter((step) => step.phase === phase))

  function endDrag() {
    setDragged(undefined)
    setTarget(undefined)
  }

  function drop(phase: Phase, index: number) {
    if (dragged) onMove(dragged, phase, index)
    endDrag()
  }

  // Past either end of a phase, the arrows carry a step into the next one.
  function moveBy(step: Step, phaseIndex: number, index: number, direction: -1 | 1) {
    const group = groups[phaseIndex]
    const next = index + direction
    if (next >= 0 && next < group.length) {
      onMove(step.id, step.phase, next)
      return
    }

    const phase = phases[phaseIndex + direction]
    if (!phase) return
    setClosed((current) => current.filter((value) => value !== phase))
    onMove(step.id, phase, direction === 1 ? 0 : groups[phaseIndex - 1].length)
    // The row is rebuilt in its new phase, which would drop keyboard focus.
    requestAnimationFrame(() =>
      document.getElementById(`${step.id}-${direction === 1 ? "down" : "up"}`)?.focus(),
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {phases.map((phase, phaseIndex) => {
        const group = groups[phaseIndex]
        const open = !closed.includes(phase)
        const draggedIndex = group.findIndex((step) => step.id === dragged)

        return (
          // The arrow buttons do the same job for keyboard and touch.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <section
            key={phase}
            className="admin-card pb-1"
            aria-labelledby={`phase-${phase}`}
            onDragOver={(event) => {
              if (!draggedStep) return
              event.preventDefault()
              setTarget({ phase, index: group.length })
            }}
            onDrop={(event) => {
              event.preventDefault()
              drop(phase, group.length)
            }}
          >
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border/40 pb-3">
              <h2 id={`phase-${phase}`} className="text-xl font-medium tracking-tight">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`phase-${phase}-steps`}
                  onClick={() =>
                    setClosed((current) =>
                      open ? [...current, phase] : current.filter((value) => value !== phase),
                    )
                  }
                  className="-ml-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 transition duration-200 hover:bg-card focus-visible:outline-2 active:scale-[0.98]"
                >
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${open ? "" : "-rotate-90"}`}
                  />
                  {phaseLabels[phase]} phase
                </button>
              </h2>
              {onToggle ? (
                <div className="flex-1 basis-56">
                  <StepProgress steps={group} label={`${phaseLabels[phase]} phase completion`} />
                </div>
              ) : null}
            </div>

            <Collapse id={`phase-${phase}-steps`} open={open}>
              <ol className="divide-y divide-border/40">
                {group.length === 0 ? (
                  <li className="py-4 text-sm text-muted-foreground">No steps in this phase.</li>
                ) : null}
                {group.map((step, index) => {
                  const targeted =
                    dragged !== step.id && target?.phase === phase && target.index === index
                  const below = draggedIndex >= 0 && index > draggedIndex

                  return (
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                    <li
                      key={step.id}
                      onDragOver={(event) => {
                        if (!draggedStep) return
                        event.preventDefault()
                        event.stopPropagation()
                        setTarget({ phase, index })
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        drop(phase, index)
                      }}
                      className={`flex min-h-12 animate-admin-enter items-center gap-2 transition duration-200 hover:bg-card/60 ${step.id === dragged ? "opacity-40" : ""} ${targeted ? (below ? "shadow-[inset_0_-2px_0_black]" : "shadow-[inset_0_2px_0_black]") : ""}`}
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
                        className="flex h-10 w-6 shrink-0 cursor-grab items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <GripVertical aria-hidden="true" className="size-4" />
                      </span>

                      <label
                        className={`flex min-w-0 flex-1 items-center gap-3 py-2 text-sm ${onToggle ? "cursor-pointer" : ""}`}
                      >
                        {onToggle ? (
                          <input
                            type="checkbox"
                            checked={step.done}
                            onChange={(event) => onToggle(step.id, event.target.checked)}
                            className="step-check"
                          />
                        ) : (
                          <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">
                            {index + 1}
                          </span>
                        )}
                        <span className="step-title" data-done={step.done || undefined}>
                          {step.title}
                        </span>
                      </label>

                      <div className="flex">
                        <button
                          id={`${step.id}-up`}
                          type="button"
                          onClick={() => moveBy(step, phaseIndex, index, -1)}
                          disabled={phaseIndex === 0 && index === 0}
                          aria-label={`Move ${step.title} up`}
                          className={iconButton}
                        >
                          <ArrowUp aria-hidden="true" className="size-4" />
                        </button>
                        <button
                          id={`${step.id}-down`}
                          type="button"
                          onClick={() => moveBy(step, phaseIndex, index, 1)}
                          disabled={phaseIndex === phases.length - 1 && index === group.length - 1}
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
                  )
                })}
              </ol>
              <AddStep phase={phase} full={steps.length >= maxSteps} onAdd={onAdd} />
            </Collapse>
          </section>
        )
      })}
    </div>
  )
}
