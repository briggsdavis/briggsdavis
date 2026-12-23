// Shared by the Convex functions and the admin UI, so keep this free of server imports.
export const maxSteps = 100
export const maxStepTitle = 160

const rounds = [
  "Revision 1",
  "Change round 1",
  "Revision 2",
  "Change round 2",
  "Revision 3",
  "Change round 3",
]

export const defaultSteps = {
  website: [
    "Contract drafting",
    "Contract signing",
    "Scoping",
    "Initial build",
    ...rounds,
    "Admin side building",
    "Site-wide visual check",
    "Site-wide admin check",
    "Technical check",
    "Google Lighthouse check",
    "SEO audit",
    "GEO audit",
    "Security check",
    "Launch",
  ],
  system: [
    "Contract drafting",
    "Contract signing",
    "Scoping",
    "Initial system build",
    "Initial UI build",
    ...rounds,
    "Technical check",
    "UI check",
    "Security check",
    "Launch",
  ],
}

export function moveStep<T extends { id: string }>(steps: T[], id: string, to: number) {
  const step = steps.find((item) => item.id === id)
  if (!step) return steps

  const rest = steps.filter((item) => item.id !== id)
  return [...rest.slice(0, to), step, ...rest.slice(to)]
}
