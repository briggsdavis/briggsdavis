import { useMutation, useQuery } from "convex/react"
import { useState, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { routes } from "@/app/routes"
import DeleteButton from "@/components/delete-button"
import KindPicker from "@/components/kind-picker"
import StatusSwitch from "@/components/status-switch"
import StepEditor from "@/components/step-editor"
import StepProgress from "@/components/step-progress"
import { primaryButton, quietButton, secondaryButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { summary, type OngoingProject } from "@/lib/ongoing"
import { useOngoingProject } from "@/lib/use-ongoing-project"
import { api } from "../../convex/_generated/api"

function DetailsForm({ project, close }: { project: OngoingProject; close: () => void }) {
  const update = useMutation(api.ongoing.update)
  const [kind, setKind] = useState(project.kind)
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
        finishDate: String(data.get("finishDate")) || undefined,
        kind,
      })
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the project. Try again."))
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={pending} className="animate-admin-enter">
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
          Finish date (optional)
          <input
            className={inputClass}
            name="finishDate"
            type="date"
            defaultValue={project.finishDate}
          />
        </label>
        <KindPicker value={kind} onChange={setKind} />
        <div className="flex items-center gap-3">
          <button type="submit" className={primaryButton}>
            {pending ? "Saving…" : "Save changes"}
          </button>
          <button type="button" onClick={close} className={quietButton}>
            Cancel
          </button>
        </div>
      </fieldset>
      {kind === project.kind ? null : (
        <p className="mt-4 animate-admin-enter text-sm text-muted-foreground">
          Saving updates the default steps to match the new type. Ticked steps and steps you added
          stay.
        </p>
      )}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function ProjectView({ project }: { project: OngoingProject }) {
  const remove = useMutation(api.ongoing.remove)
  const navigate = useNavigate()
  const { error, setStatus, add, toggle, move, remove: removeStep } = useOngoingProject(project)
  const [editing, setEditing] = useState(false)

  return (
    <section>
      <title>{`${project.title} | Briggs Davis`}</title>

      <div className="admin-card mb-6">
        {editing ? (
          <DetailsForm project={project} close={() => setEditing(false)} />
        ) : (
          <div className="flex animate-admin-enter flex-wrap items-end justify-between gap-6">
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">
                {project.title}
              </h1>
              <p className="mt-3 text-muted-foreground">{summary(project)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusSwitch
                value={project.status}
                label={`Status of ${project.title}`}
                onChange={setStatus}
              />
              <button type="button" onClick={() => setEditing(true)} className={secondaryButton}>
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

        <div className="mt-6">
          <StepProgress steps={project.steps} label="Project completion" />
        </div>
      </div>

      {error ? (
        <p role="alert" className="admin-card mb-6 text-sm text-red-800">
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

  if (!projects)
    return (
      <output className="admin-card block text-sm text-muted-foreground">Loading project…</output>
    )
  if (!project)
    return (
      <div className="admin-card">
        <h1 className="text-3xl font-semibold tracking-tight">Project not found.</h1>
        <Link to={routes.adminOngoing} className={`${secondaryButton} mt-6`}>
          Back to ongoing
        </Link>
      </div>
    )

  return <ProjectView key={project._id} project={project} />
}
