import type { FunctionReturnType } from "convex/server"
import { matchPath } from "react-router"
import { routes } from "@/app/routes"
import type { api } from "../../convex/_generated/api"

type Project = NonNullable<FunctionReturnType<typeof api.projects.single>>
type Schema = Record<string, unknown>
type Page = {
  title: string
  description: string
  schemaType?: string
  service?: string
  parent?: string
  name: string
  noIndex?: boolean
}

const siteName = "Briggs Davis"
const siteUrl = "https://briggsdavis.com"
const logo = `${siteUrl}/brand/logo.png`
const organizationId = `${siteUrl}/#organization`
const websiteId = `${siteUrl}/#website`

const pages: Record<string, Page> = {
  [routes.home]: {
    name: "Home",
    title: `${siteName} • Websites, Apps & Custom Software`,
    description:
      "Briggs Davis is a small team building websites, apps, and custom software. Work directly with us, from the first conversation to launch.",
  },
  [routes.services]: {
    name: "Services",
    title: `Web & App Development Services • ${siteName}`,
    description:
      "Web development and native mobile app development, designed around the business behind the product.",
  },
  [routes.webDevelopment]: {
    name: "Web Development",
    title: `Web Development • ${siteName}`,
    description:
      "Marketing sites, web applications, commerce, booking, and internal tools, designed and built by one team from strategy to launch and support.",
    service: "Web development",
    parent: routes.services,
  },
  [routes.appDevelopment]: {
    name: "App Development",
    title: `App Development for iOS & Android • ${siteName}`,
    description:
      "Native iOS and Android apps, from product design and backend systems to app store release and support.",
    service: "Mobile app development",
    parent: routes.services,
  },
  [routes.approach]: {
    name: "Approach",
    title: `Our Approach • ${siteName}`,
    description:
      "How a Briggs Davis project runs: discovery, an early working prototype, dedicated revision rounds, and a tested launch.",
  },
  [routes.work]: {
    name: "Work",
    title: `Our Work • ${siteName}`,
    description:
      "Websites and digital products built by Briggs Davis, shaped around the businesses that use them.",
    schemaType: "CollectionPage",
  },
  [routes.contact]: {
    name: "Contact",
    title: `Contact • ${siteName}`,
    description: "Start a conversation with Briggs Davis about your next digital product.",
    schemaType: "ContactPage",
  },
  [routes.admin]: {
    name: "Studio",
    title: siteName,
    description: "Team access to Briggs Davis.",
    noIndex: true,
  },
  [routes.login]: {
    name: "Log in",
    title: `Log in • ${siteName}`,
    description: "Team access to Briggs Davis.",
    noIndex: true,
  },
  [routes.signup]: {
    name: "Create account",
    title: `Create account • ${siteName}`,
    description: "Create your Briggs Davis team account.",
    noIndex: true,
  },
}

export const indexablePaths = Object.keys(pages).filter((path) => !pages[path].noIndex)
export const absoluteUrl = (path: string) => `${siteUrl}${path}`
export const projectSlug = (pathname: string) =>
  matchPath(routes.project(":id"), pathname)?.params.id

const siteSchema: Schema[] = [
  {
    "@type": "Organization",
    "@id": organizationId,
    name: siteName,
    url: absoluteUrl(routes.home),
    logo: { "@type": "ImageObject", url: logo, width: 500, height: 500 },
    description: pages[routes.home].description,
    email: "hello@briggsdavis.com",
  },
  {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteName,
    url: absoluteUrl(routes.home),
    inLanguage: "en",
    publisher: { "@id": organizationId },
  },
]

function breadcrumbs(url: string, trail: { name: string; path: string }[]): Schema {
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  }
}

const crumb = (path: string) => ({ name: pages[path].name, path })

function webPage(url: string, page: { title: string; description: string; type?: string }) {
  return {
    "@type": page.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.title,
    description: page.description,
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
  }
}

type Seo = {
  title: string
  description: string
  canonical?: string
  image: string
  largeImage: boolean
  noIndex: boolean
  schema: Schema[]
}

/** `project` is only read on project pages. */
export function getSeo(pathname: string, project?: Project | null): Seo {
  const page = pages[pathname]
  const slug = projectSlug(pathname)

  if (page) {
    const url = absoluteUrl(pathname)
    const base = { ...page, canonical: url, image: logo, largeImage: false }
    if (page.noIndex) return { ...base, canonical: undefined, noIndex: true, schema: [] }

    const schema: Schema = webPage(url, { ...page, type: page.schemaType })
    const extra: Schema[] = []
    if (pathname === routes.home) schema.about = { "@id": organizationId }
    else {
      const trail = [routes.home, ...(page.parent ? [page.parent] : []), pathname].map(crumb)
      schema.breadcrumb = { "@id": `${url}#breadcrumb` }
      extra.push(breadcrumbs(url, trail))
    }
    if (page.service) {
      schema.mainEntity = { "@id": `${url}#service` }
      extra.push({
        "@type": "Service",
        "@id": `${url}#service`,
        name: page.name,
        serviceType: page.service,
        description: page.description,
        url,
        provider: { "@id": organizationId },
      })
    }

    return { ...base, noIndex: false, schema: [...siteSchema, schema, ...extra] }
  }

  if (slug && project) {
    const url = absoluteUrl(routes.project(project.slug))
    const title = `${project.title} Case Study • ${siteName}`
    const description = project.summary
    const image = project.coverUrl ?? logo

    return {
      title,
      description,
      canonical: url,
      image,
      largeImage: Boolean(project.coverUrl),
      noIndex: false,
      schema: [
        ...siteSchema,
        {
          ...webPage(url, { title, description }),
          breadcrumb: { "@id": `${url}#breadcrumb` },
          mainEntity: { "@id": `${url}#project` },
        },
        breadcrumbs(url, [
          crumb(routes.home),
          crumb(routes.work),
          { name: project.title, path: routes.project(project.slug) },
        ]),
        {
          "@type": "CreativeWork",
          "@id": `${url}#project`,
          name: project.title,
          description,
          genre: project.category,
          url,
          creator: { "@id": organizationId },
          ...(project.coverUrl ? { image: project.coverUrl } : {}),
          ...(project.updatedAt ? { dateModified: new Date(project.updatedAt).toISOString() } : {}),
          ...(project.url
            ? { about: { "@type": "WebSite", name: project.title, url: project.url } }
            : {}),
        },
      ],
    }
  }

  return {
    title: `Page Not Found • ${siteName}`,
    description: "The page you are looking for is not available.",
    image: logo,
    largeImage: false,
    noIndex: true,
    schema: [],
  }
}

type HeadTag = { tag: string; attributes: Record<string, string>; text?: string }

/** The complete per-page head. The server prints these tags and the browser swaps them. */
export function headTags(seo: Seo): HeadTag[] {
  const meta = (key: "name" | "property", name: string, content: string): HeadTag => ({
    tag: "meta",
    attributes: { [key]: name, content },
  })

  return [
    { tag: "title", attributes: {}, text: seo.title },
    meta("name", "description", seo.description),
    ...(seo.noIndex ? [meta("name", "robots", "noindex")] : []),
    ...(seo.canonical
      ? [
          { tag: "link", attributes: { rel: "canonical", href: seo.canonical } },
          meta("property", "og:url", seo.canonical),
        ]
      : []),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", siteName),
    meta("property", "og:title", seo.title),
    meta("property", "og:description", seo.description),
    meta("property", "og:image", seo.image),
    meta("name", "twitter:card", seo.largeImage ? "summary_large_image" : "summary"),
    meta("name", "twitter:title", seo.title),
    meta("name", "twitter:description", seo.description),
    meta("name", "twitter:image", seo.image),
    ...(seo.schema.length
      ? [
          {
            tag: "script",
            attributes: { type: "application/ld+json" },
            text: JSON.stringify({ "@context": "https://schema.org", "@graph": seo.schema }),
          },
        ]
      : []),
  ]
}
