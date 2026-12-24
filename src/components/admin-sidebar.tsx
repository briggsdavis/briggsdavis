import { useQuery } from "convex/react"
import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { NavLink, useLocation } from "react-router"
import { routes } from "@/app/routes"
import Collapse from "@/components/collapse"
import { iconButton } from "@/lib/button-class"
import { completion, statusLabels } from "@/lib/ongoing"
import { api } from "../../convex/_generated/api"

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 flex-1 items-center rounded-lg px-4 text-sm font-medium transition duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 ${isActive ? "bg-black text-white" : "text-muted-foreground hover:bg-card hover:text-foreground"}`

export default function AdminSidebar({
  menuOpen,
  closeMenu,
}: {
  menuOpen: boolean
  closeMenu: () => void
}) {
  const { pathname } = useLocation()
  const projects = useQuery(api.ongoing.list)
  const sorted = projects?.toSorted(
    (a, b) => Number(a.status === "pipeline") - Number(b.status === "pipeline"),
  )
  const [contentOpen, setContentOpen] = useState(pathname.startsWith(routes.adminProjects))
  const [expanded, setExpanded] = useState(pathname.startsWith(routes.adminOngoing))

  return (
    <aside
      id="admin-sidebar"
      className={`${menuOpen ? "block" : "hidden"} border-b border-border/40 p-3 md:sticky md:top-16 md:block md:h-[calc(100svh-4rem)] md:w-60 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0`}
    >
      <nav aria-label="Admin" className="grid grid-cols-1 gap-1">
        <NavLink to={routes.admin} end onClick={closeMenu} className={linkClass}>
          Analytics
        </NavLink>

        <div>
          <button
            type="button"
            onClick={() => setContentOpen((open) => !open)}
            aria-expanded={contentOpen}
            aria-controls="admin-content-links"
            className={`${linkClass({ isActive: false })} w-full cursor-pointer justify-between pr-3 text-left`}
          >
            Website content
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${contentOpen ? "rotate-180" : ""}`}
            />
          </button>

          <Collapse id="admin-content-links" open={contentOpen}>
            <ul className="mt-1 ml-4 border-l border-border/40 pl-2">
              <li className="flex">
                <NavLink to={routes.adminProjects} onClick={closeMenu} className={linkClass}>
                  Projects
                </NavLink>
              </li>
            </ul>
          </Collapse>
        </div>

        <NavLink to={routes.adminInquiries} onClick={closeMenu} className={linkClass}>
          Inquiries
        </NavLink>

        <div>
          <div className="flex items-center gap-1">
            <NavLink
              to={routes.adminOngoing}
              end
              onClick={() => setExpanded(true)}
              className={linkClass}
            >
              Ongoing
            </NavLink>
            <button
              type="button"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
              aria-controls="admin-ongoing-links"
              aria-label="Ongoing projects"
              className={iconButton}
            >
              <ChevronDown
                aria-hidden="true"
                className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          <Collapse id="admin-ongoing-links" open={expanded}>
            <ul className="mt-1 ml-4 border-l border-border/40 pl-2">
              {projects?.length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted-foreground">No ongoing projects.</li>
              ) : null}
              {sorted?.map((project) => (
                <li key={project._id}>
                  <NavLink
                    to={routes.adminOngoingProject(project._id)}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      `flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 text-sm transition duration-200 focus-visible:outline-2 active:scale-[0.97] ${isActive ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-card hover:text-foreground"}`
                    }
                  >
                    <span
                      aria-hidden="true"
                      title={statusLabels[project.status]}
                      className={`size-2 shrink-0 rounded-full border transition-colors ${project.status === "active" ? "border-green-600 bg-green-600" : "border-muted-foreground"}`}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {project.title}
                      <span className="sr-only">, {statusLabels[project.status]}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums">
                      {completion(project.steps).percent}%
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </Collapse>
        </div>

        <NavLink to={routes.adminMeetings} onClick={closeMenu} className={linkClass}>
          Meeting notes
        </NavLink>
        <NavLink to={routes.adminResources} onClick={closeMenu} className={linkClass}>
          Resources
        </NavLink>
      </nav>
    </aside>
  )
}
