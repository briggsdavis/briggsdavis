import { completion } from "@/lib/ongoing"
import type { Step } from "../../convex/model/steps"

export default function StepProgress({ steps, label }: { steps: Step[]; label: string }) {
  const { done, percent } = completion(steps)
  // Hue 0 is red, 130 is green.
  const hue = percent * 1.3

  return (
    <div className="flex items-center gap-4 text-sm tabular-nums">
      {/* A native progress element cannot animate its fill in every browser. */}
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 min-w-20 flex-1 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full min-w-2 rounded-full transition-[width,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ width: `${percent}%`, backgroundColor: `hsl(${hue} 84% 45%)` }}
        />
      </div>
      <span className="shrink-0 text-muted-foreground">
        {done} of {steps.length} done
      </span>
    </div>
  )
}
