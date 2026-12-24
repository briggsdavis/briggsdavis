import { completion, phaseLabels } from "@/lib/ongoing"
import { phases, type Step } from "../../convex/model/steps"

export default function StepChecklist({
  steps,
  onToggle,
}: {
  steps: Step[]
  onToggle: (id: string, done: boolean) => void
}) {
  return (
    <div className="grid gap-x-10 gap-y-6 md:grid-cols-3">
      {phases.map((phase) => {
        const group = steps.filter((step) => step.phase === phase)

        return (
          <section key={phase}>
            <h4 className="mb-2 flex justify-between gap-3 border-b border-border/40 pb-2 text-sm font-medium">
              {phaseLabels[phase]}
              <span className="font-normal text-muted-foreground tabular-nums">
                {completion(group).done} of {group.length}
              </span>
            </h4>
            {group.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">No steps yet.</p>
            ) : (
              <ul>
                {group.map((step) => (
                  <li key={step.id}>
                    <label className="-mx-2 flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm transition-colors duration-200 hover:bg-card">
                      <input
                        type="checkbox"
                        checked={step.done}
                        onChange={(event) => onToggle(step.id, event.target.checked)}
                        className="step-check"
                      />
                      <span className="step-title" data-done={step.done || undefined}>
                        {step.title}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
