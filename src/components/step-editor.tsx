import { ChevronDown, Trash2 } from "lucide-react"
import { useState, type KeyboardEvent } from "react"
import Collapse from "@/components/collapse"
import { dropLine, useDragSort } from "@/components/drag-sort"
import StepProgress from "@/components/step-progress"
import { secondaryButton, trashButton } from "@/lib/button-class"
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
  const groups = phases.map((phase) => steps.filter((step) => step.phase === phase))

  function drop(id: string, place: string) {
    const [phaseIndex, index] = place.split(":").map(Number)
    onMove(id, phases[phaseIndex], index)
  }

  // Past either end of a phase, a step goes into the next one.
  function moveBy(id: string, direction: -1 | 1) {
    const phaseIndex = groups.findIndex((group) => group.some((step) => step.id === id))
    if (phaseIndex === -1) return
    const next = groups[phaseIndex].findIndex((step) => step.id === id) + direction
    if (next >= 0 && next < groups[phaseIndex].length) {
      onMove(id, phases[phaseIndex], next)
      return
    }

    const phase = phases[phaseIndex + direction]
    if (!phase) return
    setClosed((current) => current.filter((value) => value !== phase))
    onMove(id, phase, direction === 1 ? 0 : groups[phaseIndex - 1].length)
  }

  const { dragged, place, rowProps, ghost } = useDragSort({ onDrop: drop, onStep: moveBy })

  return (
    <div className="grid grid-cols-1 gap-6">
      {phases.map((phase, phaseIndex) => {
        const group = groups[phaseIndex]
        const open = !closed.includes(phase)
        const draggedIndex = group.findIndex((step) => step.id === dragged)

        return (
          <section
            key={phase}
            data-drop={`${phaseIndex}:${group.length}`}
            className={`admin-card pb-1 ${dragged && place === `${phaseIndex}:${group.length}` ? "border-brand" : ""}`}
            aria-labelledby={`phase-${phase}`}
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
                  const targeted = dragged !== step.id && place === `${phaseIndex}:${index}`

                  return (
                    <li
                      key={step.id}
                      data-drop={`${phaseIndex}:${index}`}
                      {...rowProps(step.id, step.title)}
                      className={`drag-row flex min-h-12 animate-admin-enter items-center gap-2 transition duration-200 hover:bg-card/60 ${step.id === dragged ? "opacity-40" : ""} ${targeted ? dropLine(draggedIndex >= 0 && index > draggedIndex) : ""}`}
                    >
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

                      <button
                        type="button"
                        onClick={() => onRemove(step.id)}
                        aria-label={`Delete ${step.title}`}
                        title="Delete"
                        className={trashButton}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </li>
                  )
                })}
              </ol>
              <AddStep phase={phase} full={steps.length >= maxSteps} onAdd={onAdd} />
            </Collapse>
          </section>
        )
      })}
      {ghost}
    </div>
  )
}
