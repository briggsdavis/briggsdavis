import { useEffect } from "react"
import { useLocation } from "react-router"
import { getSeo, headTags, projectSlug } from "@/app/seo"
import { usePublicQuery } from "@/lib/public-query"
import { api } from "../../convex/_generated/api"

export const RouteMetadata = () => {
  const { pathname } = useLocation()
  const slug = projectSlug(pathname)
  const project = usePublicQuery(api.projects.single, slug ? { slug } : "skip")

  useEffect(() => {
    if (slug && project === undefined) return

    const elements = headTags(getSeo(pathname, project)).map(({ tag, attributes, text }) => {
      const element = document.createElement(tag)
      element.dataset.seo = ""
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
      if (text !== undefined) element.textContent = text
      return element
    })
    document.head.querySelectorAll("[data-seo]").forEach((element) => element.remove())
    document.head.append(...elements)
  }, [pathname, project, slug])

  return null
}
