import type { Doc } from "../../convex/_generated/dataModel"

export type Step = Doc<"ongoing">["steps"][number]

export const kindLabels = { website: "Website", system: "System" }

export function completion(steps: Step[]) {
  const done = steps.filter((step) => step.done).length
  // Rounded down, so 100% always means every step is done.
  return { done, percent: steps.length ? Math.floor((done / steps.length) * 100) : 0 }
}

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" })

export const formatFinishDate = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`))
