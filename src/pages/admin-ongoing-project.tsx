import { useMutation, useQuery } from "convex/react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { routes } from "@/app/routes"
import DeleteButton from "@/components/delete-button"
import StepEditor from "@/components/step-editor"
import StepProgress from "@/components/step-progress"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { formatFinishDate, kindLabels } from "@/lib/ongoing"
import { useOngoingSteps } from "@/lib/use-ongoing-steps"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

function DetailsForm({ project, close }: { project: Doc<"ongoing">; close: () => void }) {
  const update = useMutation(api.ongoing.update)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    setPending(true)
    setError("")

    try {
      await update({
        id: project._id,
        title: String(data.get("title")),
        finishDate: String(data.get("finishDate")),
      })
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the project. Try again."))
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={pending}>
      <fieldset disabled={pending} className="flex flex-wrap items-end gap-4 disabled:opacity-60">
        <label className="grid flex-1 basis-60 gap-2 text-sm">
          Title
          <input
            className={inputClass}
            name="title"
            defaultValue={project.title}
            maxLength={120}
            required
          />
        </label>
        <label className="grid basis-52 gap-2 text-sm">
          Finish date
          <input
            className={inputClass}
            name="finishDate"
            type="date"
            defaultValue={project.finishDate}
            required
          />
        </label>
        <div className="flex min-h-13 items-center gap-6">
          <button
            type="submit"
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-black/80"
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
          <button type="button" onClick={close} className="min-h-11 text-sm">
            Cancel
          </button>
        </div>
      </fieldset>
      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function OngoingProject({ project }: { project: Doc<"ongoing"> }) {
  const remove = useMutation(api.ongoing.remove)
  const navigate = useNavigate()
  const { error, add, toggle, move, remove: removeStep } = useOngoingSteps(project)
  const [editing, setEditing] = useState(false)

  return (
    <section>
      <title>{`${project.title} | Briggs Davis`}</title>

      {editing ? (
        <DetailsForm project={project} close={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <h1 className="text-4xl font-semibold tracking-tight wrap-anywhere sm:text-5xl">
              {project.title}
            </h1>
            <p className="mt-3 text-muted-foreground">
              {kindLabels[project.kind]}, due {formatFinishDate(project.finishDate)}
            </p>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-11 rounded-full border border-border/60 px-6 text-sm transition-colors hover:bg-card"
            >
              Edit
            </button>
            <DeleteButton
              title={project.title}
              onDelete={async () => {
                await remove({ id: project._id })
                navigate(routes.adminOngoing, { replace: true })
              }}
            />
          </div>
        </div>
      )}

      <div className="my-8">
        <StepProgress steps={project.steps} />
      </div>

      {error ? (
        <p role="alert" className="mb-4 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <StepEditor
        steps={project.steps}
        onAdd={add}
        onMove={move}
        onRemove={removeStep}
        onToggle={toggle}
      />
    </section>
  )
}

export default function AdminOngoingProject() {
  const { id } = useParams()
  const projects = useQuery(api.ongoing.list)
  const project = projects?.find((item) => item._id === id)

  if (!projects) return <output className="text-sm text-muted-foreground">Loading project…</output>
  if (!project)
    return (
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">Project not found.</h1>
        <Link to={routes.adminOngoing} className="mt-6 inline-block text-sm">
          Back to ongoing
        </Link>
      </div>
    )

  return <OngoingProject key={project._id} project={project} />
}
