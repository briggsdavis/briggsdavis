// Shared by the Convex functions and the admin UI, so keep this free of server imports.
export const maxSteps = 100
export const maxStepTitle = 160

export const phases = ["contract", "build", "check"] as const
export type Phase = (typeof phases)[number]
export type Kind = "website" | "system" | "both"
export type Step = { id: string; title: string; done: boolean; phase: Phase }

const contract = ["Contract drafting", "Contract signing", "Scoping"]
const rounds = [
  "Revision 1",
  "Change round 1",
  "Revision 2",
  "Change round 2",
  "Revision 3",
  "Change round 3",
]

const defaultSteps: Record<Kind, Record<Phase, string[]>> = {
  website: {
    contract,
    build: ["Initial build", ...rounds, "Admin side building"],
    check: [
      "Site-wide visual check",
      "Site-wide admin check",
      "Technical check",
      "Google Lighthouse check",
      "SEO audit",
      "GEO audit",
      "Security check",
      "Launch",
    ],
  },
  system: {
    contract,
    build: ["Initial system build", "Initial UI build", ...rounds],
    check: ["Technical check", "UI check", "Security check", "Launch"],
  },
  both: {
    contract,
    build: [
      "Initial build",
      "Initial system build",
      "Initial UI build",
      ...rounds,
      "Admin side building",
    ],
    check: [
      "Site-wide visual check",
      "Site-wide admin check",
      "Technical check",
      "UI check",
      "Google Lighthouse check",
      "SEO audit",
      "GEO audit",
      "Security check",
      "Launch",
    ],
  },
}

const defaultsFor = (kind: Kind) =>
  phases.flatMap((phase) => defaultSteps[kind][phase].map((title) => ({ title, phase })))

const phaseByTitle = new Map(defaultsFor("both").map(({ title, phase }) => [title, phase]))

export const createStep = (title: string, phase: Phase): Step => ({
  id: crypto.randomUUID(),
  title,
  done: false,
  phase,
})

export const createDefaultSteps = (kind: Kind) =>
  defaultsFor(kind).map(({ title, phase }) => createStep(title, phase))

const sortByPhase = (steps: Step[]) =>
  phases.flatMap((phase) => steps.filter((step) => step.phase === phase))

// Steps saved before phases existed have none. Known titles get their default phase, and custom
// ones join the step before them.
export function withPhases(steps: (Omit<Step, "phase"> & { phase?: Phase })[]) {
  let previous: Phase = "contract"

  return sortByPhase(
    steps.map((step) => {
      previous = step.phase ?? phaseByTitle.get(step.title) ?? previous
      return { ...step, phase: previous }
    }),
  )
}

// `to` is a position within the phase.
export function moveStep(steps: Step[], id: string, phase: Phase, to: number) {
  const step = steps.find((item) => item.id === id)
  if (!step) return steps

  const rest = steps.filter((item) => item.id !== id)
  const group = rest.filter((item) => item.phase === phase)
  const others = rest.filter((item) => item.phase !== phase)
  return sortByPhase([...others, ...group.slice(0, to), { ...step, phase }, ...group.slice(to)])
}

// Adds the default steps the new type brings, and drops unticked ones only the old type had.
// Custom and ticked steps always stay.
export function changeKind(steps: Step[], from: Kind, to: Kind) {
  const before = new Set(defaultsFor(from).map((step) => step.title))
  const defaults = defaultsFor(to)
  const after = new Set(defaults.map((step) => step.title))
  const result = steps.filter(
    (step) => step.done || !before.has(step.title) || after.has(step.title),
  )

  defaults.forEach(({ title, phase }, index) => {
    if (before.has(title) || result.some((step) => step.title === title)) return

    const earlier = new Set(
      defaults
        .slice(0, index)
        .filter((step) => step.phase === phase)
        .map((step) => step.title),
    )
    const previous = result.findLastIndex((step) => step.phase === phase && earlier.has(step.title))
    const first = result.findIndex((step) => step.phase === phase)
    const position = previous >= 0 ? previous + 1 : first >= 0 ? first : result.length
    result.splice(position, 0, createStep(title, phase))
  })

  return sortByPhase(result)
}
