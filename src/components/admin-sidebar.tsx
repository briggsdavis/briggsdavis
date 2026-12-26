import { useQuery } from "convex/react"
import {
  BriefcaseBusiness,
  ChartPie,
  ChevronDown,
  Folder,
  Images,
  Inbox,
  Library,
  ListChecks,
  LogOut,
  NotebookPen,
  PanelsTopLeft,
  SquareArrowOutUpRight,
  type LucideIcon,
} from "lucide-react"
import * as m from "motion/react-m"
import { useState } from "react"
import { Link, NavLink, useLocation } from "react-router"
import { routes } from "@/app/routes"
import { ActivePill, PillGroup } from "@/components/active-pill"
import Collapse from "@/components/collapse"
import NavIcon from "@/components/nav-icon"
import { iconButton } from "@/lib/button-class"
import { completion, statusLabels } from "@/lib/ongoing"
import { api } from "../../convex/_generated/api"

const itemClass = (active = false) =>
  `admin-nav-item relative flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 ${active ? "text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`

const chevronClass = (open: boolean) =>
  `size-4 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`

function Item({
  to,
  label,
  Icon,
  end,
  onClick,
}: {
  to: string
  label: string
  Icon: LucideIcon
  end?: boolean
  onClick: () => void
}) {
  const { pathname } = useLocation()

  return (
    <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => itemClass(isActive)}>
      {({ isActive }) => (
        <>
          {isActive ? <ActivePill current={pathname} radius={8} /> : null}
          <NavIcon Icon={Icon} />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function StudioLogo() {
  return (
    <Link
      to={routes.admin}
      className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
      aria-label="Briggs Davis studio"
    >
      <img src="/brand/logo.png" alt="" className="size-8 object-contain" />
      <span className="text-lg font-semibold tracking-tight">Studio</span>
    </Link>
  )
}

export default function AdminSidebar({
  menuOpen,
  closeMenu,
  logout,
  loggingOut,
}: {
  menuOpen: boolean
  closeMenu: () => void
  logout: () => void
  loggingOut: boolean
}) {
  const { pathname } = useLocation()
  const projects = useQuery(api.ongoing.list)
  const sorted = projects?.toSorted(
    (a, b) => Number(a.status === "pipeline") - Number(b.status === "pipeline"),
  )
  const [contentOpen, setContentOpen] = useState(pathname.startsWith(routes.adminProjects))
  const [expanded, setExpanded] = useState(pathname.startsWith(routes.adminOngoing))

  return (
    <m.aside
      id="admin-sidebar"
      // Motion allows for page scroll in fixed elements, not in sticky ones.
      layoutRoot
      layoutScroll
      className={`${menuOpen ? "flex" : "hidden"} admin-card flex-col gap-6 p-3 md:fixed md:top-4 md:flex md:h-[calc(100svh-2rem)] md:w-64 md:overflow-y-auto`}
    >
      <div className="hidden px-3 pt-3 md:block">
        <StudioLogo />
      </div>

      <PillGroup>
        <nav aria-label="Admin" className="isolate grid grid-cols-1 gap-1">
          <Item to={routes.admin} end label="Analytics" Icon={ChartPie} onClick={closeMenu} />

          <div>
            <button
              type="button"
              onClick={() => setContentOpen((open) => !open)}
              aria-expanded={contentOpen}
              aria-controls="admin-content-links"
              className={`${itemClass()} w-full`}
            >
              <NavIcon Icon={PanelsTopLeft} />
              <span className="flex-1">Website content</span>
              <ChevronDown aria-hidden="true" className={chevronClass(contentOpen)} />
            </button>

            <Collapse id="admin-content-links" open={contentOpen} spill>
              <ul className="mt-1 ml-5 border-l border-border/60 pl-2">
                <li className="flex">
                  <Item
                    to={routes.adminProjects}
                    label="Projects"
                    Icon={Images}
                    onClick={closeMenu}
                  />
                </li>
              </ul>
            </Collapse>
          </div>

          <Item
            to={routes.adminMeetings}
            label="Meeting notes"
            Icon={NotebookPen}
            onClick={closeMenu}
          />

          <div>
            <div className="flex items-center gap-1">
              <Item
                to={routes.adminOngoing}
                end
                label="Ongoing"
                Icon={ListChecks}
                onClick={() => {
                  setExpanded(true)
                  closeMenu()
                }}
              />
              <button
                type="button"
                onClick={() => setExpanded((open) => !open)}
                aria-expanded={expanded}
                aria-controls="admin-ongoing-links"
                aria-label="Ongoing projects"
                className={iconButton}
              >
                <ChevronDown aria-hidden="true" className={chevronClass(expanded)} />
              </button>
            </div>

            <Collapse id="admin-ongoing-links" open={expanded} spill>
              <ul className="mt-1 ml-5 border-l border-border/60 pl-2">
                {projects?.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">No ongoing projects.</li>
                ) : null}
                {sorted?.map((project) => (
                  <li key={project._id}>
                    <NavLink
                      to={routes.adminOngoingProject(project._id)}
                      onClick={closeMenu}
                      title={statusLabels[project.status]}
                      className={({ isActive }) =>
                        `admin-nav-item relative flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm transition duration-200 focus-visible:outline-2 active:scale-[0.97] ${isActive ? "font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive ? (
                            <ActivePill current={pathname} radius={8} className="bg-secondary" />
                          ) : null}
                          <NavIcon
                            Icon={Folder}
                            className={project.status === "active" ? "text-emerald-500" : ""}
                          />
                          <span className="relative min-w-0 flex-1 truncate">
                            {project.title}
                            <span className="sr-only">, {statusLabels[project.status]}</span>
                          </span>
                          <span className="shrink-0 text-xs tabular-nums">
                            {completion(project.steps).percent}%
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </Collapse>
          </div>

          <Item to={routes.adminResources} label="Resources" Icon={Library} onClick={closeMenu} />
          <Item
            to={routes.adminInternships}
            label="Internship Hunt"
            Icon={BriefcaseBusiness}
            onClick={closeMenu}
          />
          <Item to={routes.adminInquiries} label="Inquiries" Icon={Inbox} onClick={closeMenu} />
        </nav>
      </PillGroup>

      <div className="mt-auto grid grid-cols-1 gap-1 border-t border-border/60 pt-3">
        <Link to={routes.home} className={itemClass()}>
          <NavIcon Icon={SquareArrowOutUpRight} />
          View site
        </Link>
        <button type="button" onClick={logout} disabled={loggingOut} className={itemClass()}>
          <NavIcon Icon={LogOut} />
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </div>
    </m.aside>
  )
}
