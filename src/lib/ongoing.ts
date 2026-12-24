import type { FunctionReturnType } from "convex/server"
import type { api } from "../../convex/_generated/api"
import { phases, type Step } from "../../convex/model/steps"

export type OngoingProject = FunctionReturnType<typeof api.ongoing.list>[number]
export type Status = OngoingProject["status"]

const kindLabels = { website: "Website", system: "System", both: "Website and system" }
export const statusLabels = { active: "Active", pipeline: "In pipeline" }
export const phaseLabels = { contract: "Contract", build: "Build", check: "Check" }

export function completion(steps: Step[]) {
  const done = steps.filter((step) => step.done).length
  // Rounded down, so 100% always means every step is done.
  return { done, percent: steps.length ? Math.floor((done / steps.length) * 100) : 0 }
}

// The first phase with work left.
function currentPhase(steps: Step[]) {
  if (steps.length === 0) return "No steps yet"
  const phase = phases.find((value) => steps.some((step) => step.phase === value && !step.done))
  return phase ? `${phaseLabels[phase]} phase` : "All steps done"
}

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })

// Such as "Website, due Jan 5, 2027. Build phase."
export function summary({ kind, finishDate, steps }: OngoingProject) {
  const due = finishDate ? `, due ${dateFormat.format(new Date(`${finishDate}T00:00:00Z`))}` : ""
  return `${kindLabels[kind]}${due}. ${currentPhase(steps)}.`
}
