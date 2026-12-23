import type { Step } from "@/lib/ongoing"

export default function StepChecklist({
  steps,
  onToggle,
}: {
  steps: Step[]
  onToggle: (id: string, done: boolean) => void
}) {
  if (steps.length === 0) return <p className="text-sm text-muted-foreground">No steps yet.</p>

  return (
    <ul className="gap-x-10 sm:columns-2 xl:columns-3">
      {steps.map((step) => (
        <li key={step.id} className="break-inside-avoid">
          <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={step.done}
              onChange={(event) => onToggle(step.id, event.target.checked)}
              className="size-4 shrink-0 accent-black"
            />
            <span
              className={`min-w-0 wrap-anywhere ${step.done ? "text-muted-foreground line-through" : ""}`}
            >
              {step.title}
            </span>
          </label>
        </li>
      ))}
    </ul>
  )
}
