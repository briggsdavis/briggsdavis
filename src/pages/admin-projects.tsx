import { usePaginatedQuery } from "convex/react"
import { Link, useLocation } from "react-router"
import { routes } from "@/app/routes"
import { primaryButton, secondaryButton } from "@/lib/button-class"
import { api } from "../../convex/_generated/api"
import DeleteProject from "../components/delete-project"

export default function AdminProjects() {
  const { state } = useLocation()
  const notice = typeof state?.notice === "string" ? state.notice : ""
  const { results, status, loadMore } = usePaginatedQuery(
    api.projects.adminList,
    {},
    { initialNumItems: 20 },
  )

  return (
    <section>
      <title>Projects | Briggs Davis</title>

      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
        </div>
        <Link to={routes.adminNewProject} className={primaryButton}>
          New project
        </Link>
      </div>

      {notice ? (
        <output className="admin-card mb-6 block text-sm text-muted-foreground">{notice}</output>
      ) : null}

      {status === "LoadingFirstPage" ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading projects...
        </output>
      ) : results.length === 0 ? (
        <p className="admin-card text-muted-foreground">No projects yet.</p>
      ) : (
        <ul className="admin-card animate-admin-enter divide-y divide-border/40 py-1">
          {results.map(({ _id, ...project }) => (
            <li key={_id} className="flex flex-wrap items-center gap-5 py-6 sm:gap-8">
              {project.coverUrl ? (
                <img
                  src={project.coverUrl}
                  alt=""
                  loading="lazy"
                  className="aspect-video w-32 shrink-0 rounded-lg object-cover sm:w-44"
                />
              ) : (
                <div className="aspect-video w-32 shrink-0 rounded-lg bg-card sm:w-44" />
              )}

              <div className="min-w-0 flex-1 basis-40">
                <h2 className="truncate text-xl font-medium tracking-tight sm:text-2xl">
                  <Link to={routes.adminEditProject(project.slug)} className="admin-link">
                    {project.title}
                  </Link>
                </h2>

                <Link
                  to={routes.project(project.slug)}
                  className="mt-1 block truncate text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  /work/{project.slug}
                </Link>
              </div>

              {project.featured ? (
                <span className="rounded-full border border-border/40 px-3 py-1 text-xs">
                  Featured
                </span>
              ) : null}

              <DeleteProject id={_id} title={project.title} />
            </li>
          ))}
        </ul>
      )}

      {status === "CanLoadMore" || status === "LoadingMore" ? (
        <button
          type="button"
          onClick={() => loadMore(20)}
          disabled={status === "LoadingMore"}
          className={`${secondaryButton} mt-6`}
        >
          {status === "LoadingMore" ? "Loading…" : "Load more"}
        </button>
      ) : null}
    </section>
  )
}
