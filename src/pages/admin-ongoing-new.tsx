import { useMutation } from "convex/react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import { routes } from "@/app/routes"
import StepEditor from "@/components/step-editor"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { kindLabels, type Step } from "@/lib/ongoing"
import { api } from "../../convex/_generated/api"
import { defaultSteps, moveStep } from "../../convex/model/steps"

type Kind = keyof typeof defaultSteps

const draftStep = (title: string): Step => ({ id: crypto.randomUUID(), title, done: false })

export default function AdminOngoingNew() {
  const create = useMutation(api.ongoing.create)
  const navigate = useNavigate()
  const [kind, setKind] = useState<Kind>("website")
  // One draft per type, so switching back and forth keeps edits.
  const [drafts, setDrafts] = useState(() => ({
    website: defaultSteps.website.map(draftStep),
    system: defaultSteps.system.map(draftStep),
  }))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const steps = drafts[kind]

  const changeSteps = (change: (steps: Step[]) => Step[]) =>
    setDrafts((current) => ({ ...current, [kind]: change(current[kind]) }))

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    setPending(true)
    setError("")

    try {
      const id = await create({
        title: String(data.get("title")),
        finishDate: String(data.get("finishDate")),
        kind,
        steps: steps.map((step) => step.title),
      })
      navigate(routes.adminOngoingProject(id), { replace: true })
    } catch (cause) {
      setError(errorMessage(cause, "Could not create the project. Try again."))
      setPending(false)
    }
  }

  return (
    <section>
      <title>New ongoing project | Briggs Davis</title>
      <h1 className="mb-10 text-4xl font-semibold tracking-tight sm:text-5xl">
        New ongoing project
      </h1>

      <form onSubmit={save} aria-busy={pending}>
        <fieldset
          disabled={pending}
          className="grid min-w-0 gap-10 disabled:opacity-60 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
        >
          <div className="grid content-start gap-6">
            <label className="grid gap-2 text-sm">
              Title
              <input className={inputClass} name="title" maxLength={120} required />
            </label>

            <label className="grid gap-2 text-sm">
              Finish date
              <input className={inputClass} name="finishDate" type="date" required />
            </label>

            <fieldset>
              <legend className="mb-2 text-sm">Type</legend>
              <div className="flex gap-2">
                {(["website", "system"] as const).map((value) => (
                  <label
                    key={value}
                    className="flex min-h-11 cursor-pointer items-center rounded-full border border-border/60 px-5 text-sm font-medium transition-colors has-checked:border-black has-checked:bg-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                  >
                    <input
                      type="radio"
                      name="kind"
                      value={value}
                      checked={kind === value}
                      onChange={() => setKind(value)}
                      className="sr-only"
                    />
                    {kindLabels[value]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <h2 className="mb-4 text-xl font-medium tracking-tight">Steps</h2>
            <StepEditor
              key={kind}
              steps={steps}
              onAdd={(title) => {
                changeSteps((current) => [...current, draftStep(title)])
                return true
              }}
              onMove={(id, to) => changeSteps((current) => moveStep(current, id, to))}
              onRemove={(id) => changeSteps((current) => current.filter((step) => step.id !== id))}
            />
          </div>

          <div className="flex items-center gap-6 border-t border-border/40 pt-8 lg:col-span-2">
            <button
              type="submit"
              className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-black/80 disabled:cursor-wait"
            >
              {pending ? "Creating…" : "Create project"}
            </button>
            {pending ? null : (
              <Link className="text-sm" to={routes.adminOngoing}>
                Cancel
              </Link>
            )}
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="mt-6 text-sm text-red-800">
            {error}
          </p>
        ) : null}
      </form>
    </section>
  )
}
