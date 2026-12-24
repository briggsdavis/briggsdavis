import type { OptimisticLocalStore } from "convex/browser"
import { useMutation } from "convex/react"
import { useState } from "react"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"
import { moveStep, type Phase, type Step } from "../../convex/model/steps"
import { errorMessage } from "./error-message"
import type { OngoingProject, Status } from "./ongoing"

function patchProject(
  store: OptimisticLocalStore,
  id: Id<"ongoing">,
  change: (project: OngoingProject) => Partial<OngoingProject>,
) {
  const projects = store.getQuery(api.ongoing.list, {})
  if (!projects) return

  store.setQuery(
    api.ongoing.list,
    {},
    projects.map((project) => (project._id === id ? { ...project, ...change(project) } : project)),
  )
}

const patchSteps = (
  store: OptimisticLocalStore,
  id: Id<"ongoing">,
  change: (steps: Step[]) => Step[],
) => patchProject(store, id, ({ steps }) => ({ steps: change(steps) }))

export function useOngoingProject({ _id: id }: OngoingProject) {
  const [error, setError] = useState("")
  const addStep = useMutation(api.ongoing.addStep)
  const setStatus = useMutation(api.ongoing.setStatus).withOptimisticUpdate((store, args) =>
    patchProject(store, args.id, () => ({ status: args.status })),
  )
  const setStepDone = useMutation(api.ongoing.setStepDone).withOptimisticUpdate((store, args) =>
    patchSteps(store, args.id, (steps) =>
      steps.map((step) => (step.id === args.stepId ? { ...step, done: args.done } : step)),
    ),
  )
  const reorderStep = useMutation(api.ongoing.reorderStep).withOptimisticUpdate((store, args) =>
    patchSteps(store, args.id, (steps) => moveStep(steps, args.stepId, args.phase, args.to)),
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
    setStatus: (status: Status) => run(setStatus({ id, status })),
    add: (title: string, phase: Phase) => run(addStep({ id, title, phase })),
    toggle: (stepId: string, done: boolean) => run(setStepDone({ id, stepId, done })),
    move: (stepId: string, phase: Phase, to: number) => run(reorderStep({ id, stepId, phase, to })),
    remove: (stepId: string) => run(removeStep({ id, stepId })),
  }
}
