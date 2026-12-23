import { ArrowUpRight } from "lucide-react"
import { useRef } from "react"
import { Link, useNavigate } from "react-router"
import { routes } from "@/app/routes"
import { Reveal } from "@/components/reveal"
import { openProjectWithMorph } from "@/lib/project-transition"
import { usePublicQuery } from "@/lib/public-query"
import { api } from "../../convex/_generated/api"

const FeaturedWork = () => {
  const imageRefs = useRef<(HTMLImageElement | null)[]>([])
  const navigate = useNavigate()
  const featured = usePublicQuery(api.projects.featured, {})

  const openProject = (
    event: React.MouseEvent<HTMLAnchorElement>,
    projectId: string,
    index: number,
  ) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return
    event.preventDefault()
    openProjectWithMorph({ navigate, projectId, source: imageRefs.current[index] })
  }

  return (
    <section id="featured-work" className="pt-16 pb-32">
      <div className="site-frame">
        <Reveal className="mb-16 max-w-5xl">
          <h2 className="mb-6 text-4xl font-semibold text-foreground md:text-5xl">Selected Work</h2>
          <p className="max-w-md text-muted-foreground">
            Real businesses that used a stronger online presence to elevate their brand and grow.
          </p>
        </Reveal>

        <div className="flex flex-col gap-8" aria-busy={featured === undefined}>
          {featured === undefined ? (
            <p className="text-muted-foreground">Loading projects…</p>
          ) : featured.length === 0 ? (
            <p className="text-muted-foreground">No featured projects yet.</p>
          ) : (
            featured.map((project, index) => (
              <Reveal key={project.slug}>
                <article className="group overflow-hidden lg:grid lg:grid-cols-3 lg:items-center">
                  <Link
                    to={routes.project(project.slug)}
                    data-no-page-transition
                    onClick={(event) => openProject(event, project.slug, index)}
                    aria-label={`View ${project.title}`}
                    className={`relative z-1 aspect-video overflow-hidden bg-background transition-transform duration-900 ease-[cubic-bezier(0.76,0,0.24,1)] focus-visible:outline-2 focus-visible:outline-offset-[-4px] motion-reduce:transition-none lg:col-span-2 lg:row-start-1 lg:group-focus-within:translate-x-0 lg:group-hover:translate-x-0 ${
                      index % 2 === 0
                        ? "lg:col-start-1 lg:translate-x-1/2"
                        : "lg:col-start-2 lg:-translate-x-1/2"
                    }`}
                  >
                    {project.coverUrl ? (
                      <img
                        ref={(element) => {
                          imageRefs.current[index] = element
                        }}
                        src={project.coverUrl}
                        alt={`Screenshot of the ${project.title} project`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : null}
                  </Link>

                  <div
                    className={`flex flex-col justify-center p-7 lg:row-start-1 ${
                      index % 2 === 0
                        ? "items-start lg:col-start-3"
                        : "items-end text-right lg:col-start-1"
                    }`}
                  >
                    <h3 className="mb-3 text-2xl font-semibold text-foreground lg:text-3xl">
                      <Link
                        to={routes.project(project.slug)}
                        data-no-page-transition
                        onClick={(event) => openProject(event, project.slug, index)}
                        className="inline-flex items-baseline gap-2 focus-visible:outline-2 focus-visible:outline-offset-4"
                      >
                        <span className="relative inline-block after:absolute after:right-0 after:bottom-0 after:left-0 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.76,0,0.24,1)] hover:after:scale-x-100 motion-reduce:after:transition-none">
                          {project.title}
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
                      </Link>
                    </h3>
                    {project.category ? (
                      <p className="mb-3 text-sm text-muted-foreground">{project.category}</p>
                    ) : null}
                    <p className="text-sm text-muted-foreground">{project.summary}</p>
                  </div>
                </article>
              </Reveal>
            ))
          )}
        </div>

        <div className="mt-16 flex justify-center">
          <Link to={routes.work} className="button">
            See all work
          </Link>
        </div>
      </div>
    </section>
  )
}

export default FeaturedWork
