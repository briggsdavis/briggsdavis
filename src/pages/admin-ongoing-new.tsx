import { useMutation } from "convex/react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import { routes } from "@/app/routes"
import KindPicker from "@/components/kind-picker"
import StatusSwitch from "@/components/status-switch"
import StepEditor from "@/components/step-editor"
import { primaryButton, quietButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import type { Status } from "@/lib/ongoing"
import { api } from "../../convex/_generated/api"
import {
  changeKind,
  createDefaultSteps,
  createStep,
  moveStep,
  withPhases,
  type Kind,
} from "../../convex/model/steps"

export default function AdminOngoingNew() {
  const create = useMutation(api.ongoing.create)
  const navigate = useNavigate()
  const [kind, setKind] = useState<Kind>("website")
  const [status, setStatus] = useState<Status>("active")
  const [steps, setSteps] = useState(() => createDefaultSteps("website"))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    setPending(true)
    setError("")

    try {
      const id = await create({
        title: String(data.get("title")),
        finishDate: String(data.get("finishDate")) || undefined,
        kind,
        status,
        steps: steps.map(({ title, phase }) => ({ title, phase })),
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
              Finish date (optional)
              <input className={inputClass} name="finishDate" type="date" />
            </label>

            <KindPicker
              value={kind}
              onChange={(next) => {
                setSteps((current) => changeKind(current, kind, next))
                setKind(next)
              }}
            />

            <div>
              <p aria-hidden="true" className="mb-2 text-sm">
                Status
              </p>
              <StatusSwitch value={status} label="Status" onChange={setStatus} />
            </div>
          </div>

          <div>
            <StepEditor
              steps={steps}
              onAdd={(title, phase) => {
                setSteps((current) => withPhases([...current, createStep(title, phase)]))
                return true
              }}
              onMove={(id, phase, to) => setSteps((current) => moveStep(current, id, phase, to))}
              onRemove={(id) => setSteps((current) => current.filter((step) => step.id !== id))}
            />
          </div>

          <div className="flex items-center gap-3 border-t border-border/40 pt-8 lg:col-span-2">
            <button type="submit" className={primaryButton}>
              {pending ? "Creating…" : "Create project"}
            </button>
            {pending ? null : (
              <Link className={quietButton} to={routes.adminOngoing}>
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
