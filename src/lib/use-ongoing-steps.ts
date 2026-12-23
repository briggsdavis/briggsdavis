import type { OptimisticLocalStore } from "convex/browser"
import { useMutation } from "convex/react"
import { useState } from "react"
import { api } from "../../convex/_generated/api"
import type { Doc, Id } from "../../convex/_generated/dataModel"
import { moveStep } from "../../convex/model/steps"
import { errorMessage } from "./error-message"
import type { Step } from "./ongoing"

function patchSteps(
  store: OptimisticLocalStore,
  id: Id<"ongoing">,
  change: (steps: Step[]) => Step[],
) {
  const projects = store.getQuery(api.ongoing.list, {})
  if (!projects) return

  store.setQuery(
    api.ongoing.list,
    {},
    projects.map((project) =>
      project._id === id ? { ...project, steps: change(project.steps) } : project,
    ),
  )
}

export function useOngoingSteps({ _id: id }: Doc<"ongoing">) {
  const [error, setError] = useState("")
  const addStep = useMutation(api.ongoing.addStep)
  const setStepDone = useMutation(api.ongoing.setStepDone).withOptimisticUpdate((store, args) =>
    patchSteps(store, args.id, (steps) =>
      steps.map((step) => (step.id === args.stepId ? { ...step, done: args.done } : step)),
    ),
  )
  const reorderStep = useMutation(api.ongoing.reorderStep).withOptimisticUpdate((store, args) =>
    patchSteps(store, args.id, (steps) => moveStep(steps, args.stepId, args.to)),
  )
  const removeStep = useMutation(api.ongoing.removeStep).withOptimisticUpdate((store, args) =>
    patchSteps(store, args.id, (steps) => steps.filter((step) => step.id !== args.stepId)),
  )

  async function run(action: Promise<null>) {
    setError("")
    try {
      await action
      return true
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the change. Try again."))
      return false
    }
  }

  return {
    error,
    add: (title: string) => run(addStep({ id, title })),
    toggle: (stepId: string, done: boolean) => run(setStepDone({ id, stepId, done })),
    move: (stepId: string, to: number) => run(reorderStep({ id, stepId, to })),
    remove: (stepId: string) => run(removeStep({ id, stepId })),
  }
}
