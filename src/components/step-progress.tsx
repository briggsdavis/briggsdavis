import { completion, type Step } from "@/lib/ongoing"

export default function StepProgress({ steps }: { steps: Step[] }) {
  const { done, percent } = completion(steps)

  return (
    <div className="flex items-center gap-4 text-sm tabular-nums">
      <progress
        aria-label="Completion"
        value={percent}
        max={100}
        className="h-2 min-w-20 flex-1 appearance-none overflow-hidden rounded-full bg-secondary [&::-moz-progress-bar]:bg-black [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-black"
      />
      <span className="shrink-0 text-muted-foreground">
        {done} of {steps.length} done
      </span>
    </div>
  )
}
