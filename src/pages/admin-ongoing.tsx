import { useMutation, useQuery } from "convex/react"
import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { routes } from "@/app/routes"
import DeleteButton from "@/components/delete-button"
import StepChecklist from "@/components/step-checklist"
import StepProgress from "@/components/step-progress"
import { formatFinishDate, kindLabels } from "@/lib/ongoing"
import { useOngoingSteps } from "@/lib/use-ongoing-steps"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

function OngoingRow({ project }: { project: Doc<"ongoing"> }) {
  const remove = useMutation(api.ongoing.remove)
  const { error, toggle } = useOngoingSteps(project)
  const [open, setOpen] = useState(false)
  const stepsId = `steps-${project._id}`

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={stepsId}
          aria-label={`Steps for ${project.title}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border/40 transition-colors hover:bg-card focus-visible:outline-2"
        >
          <ChevronDown
            aria-hidden="true"
            className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </button>

        <div className="min-w-0 flex-1 basis-48">
          <h2 className="truncate text-xl font-medium tracking-tight sm:text-2xl">
            <Link to={routes.adminOngoingProject(project._id)}>{project.title}</Link>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {kindLabels[project.kind]}, due {formatFinishDate(project.finishDate)}
          </p>
        </div>

        <div className="min-w-0 flex-1 basis-56">
          <StepProgress steps={project.steps} />
        </div>

        <DeleteButton title={project.title} onDelete={() => remove({ id: project._id })} />
      </div>

      <div id={stepsId} hidden={!open} className="pt-5 sm:pl-17">
        <StepChecklist steps={project.steps} onToggle={toggle} />
      </div>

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

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Ongoing</h1>
        <Link
          to={routes.adminNewOngoing}
          className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-black/80"
        >
          New project
        </Link>
      </div>

      {projects === undefined ? (
        <output className="block border-t border-border/40 py-10 text-sm text-muted-foreground">
          Loading projects…
        </output>
      ) : projects.length === 0 ? (
        <p className="border-t border-border/40 py-12 text-muted-foreground">
          No ongoing projects yet.
        </p>
      ) : (
        <ul className="divide-y divide-border/40 border-y border-border/40">
          {projects.map((project) => (
            <OngoingRow key={project._id} project={project} />
          ))}
        </ul>
      )}
    </section>
  )
}
