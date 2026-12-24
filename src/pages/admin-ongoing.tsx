import { useMutation, useQuery } from "convex/react"
import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { routes } from "@/app/routes"
import Collapse from "@/components/collapse"
import DeleteButton from "@/components/delete-button"
import StatusSwitch from "@/components/status-switch"
import StepChecklist from "@/components/step-checklist"
import StepProgress from "@/components/step-progress"
import { iconButton, primaryButton } from "@/lib/button-class"
import { statusLabels, summary, type OngoingProject } from "@/lib/ongoing"
import { useOngoingProject } from "@/lib/use-ongoing-project"
import { api } from "../../convex/_generated/api"

function OngoingRow({ project }: { project: OngoingProject }) {
  const remove = useMutation(api.ongoing.remove)
  const { error, setStatus, toggle } = useOngoingProject(project)
  const [open, setOpen] = useState(false)
  const stepsId = `steps-${project._id}`

  return (
    <li className="animate-admin-enter py-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={stepsId}
          aria-label={`Steps for ${project.title}`}
          className={iconButton}
        >
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </button>

        <div className="min-w-0 flex-1 basis-48">
          <h3 className="truncate text-xl font-medium tracking-tight sm:text-2xl">
            <Link to={routes.adminOngoingProject(project._id)} className="admin-link">
              {project.title}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{summary(project)}</p>
        </div>

        <div className="min-w-0 flex-1 basis-56">
          <StepProgress steps={project.steps} label={`${project.title} completion`} />
        </div>

        <StatusSwitch
          value={project.status}
          label={`Status of ${project.title}`}
          onChange={setStatus}
        />

        <DeleteButton title={project.title} onDelete={() => remove({ id: project._id })} />
      </div>

      <Collapse id={stepsId} open={open}>
        <div className="px-2 pt-6 sm:pl-16">
          <StepChecklist steps={project.steps} onToggle={toggle} />
        </div>
      </Collapse>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </li>
  )
}

export default function AdminOngoing() {
  const projects = useQuery(api.ongoing.list)

  return (
    <section>
      <title>Ongoing | Briggs Davis</title>

      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Ongoing</h1>
        <Link to={routes.adminNewOngoing} className={primaryButton}>
          New project
        </Link>
      </div>

      {projects === undefined ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading projects…
        </output>
      ) : projects.length === 0 ? (
        <p className="admin-card text-muted-foreground">No ongoing projects yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {(["active", "pipeline"] as const).map((status) => {
            const group = projects.filter((project) => project.status === status)

            return (
              <section
                key={status}
                aria-labelledby={`ongoing-${status}`}
                className="admin-card pb-1"
              >
                <h2 id={`ongoing-${status}`} className="mb-4 text-lg font-medium tracking-tight">
                  {statusLabels[status]}{" "}
                  <span className="font-normal text-muted-foreground">{group.length}</span>
                </h2>
                {group.length === 0 ? (
                  <p className="border-t border-border/40 py-6 text-sm text-muted-foreground">
                    {status === "active" ? "No active projects." : "Nothing in the pipeline."}
                  </p>
                ) : (
                  <ul className="divide-y divide-border/40 border-t border-border/40">
                    {group.map((project) => (
                      <OngoingRow key={project._id} project={project} />
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}
    </section>
  )
}
