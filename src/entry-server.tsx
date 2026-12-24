import { ConvexHttpClient } from "convex/browser"
import { ConvexProvider } from "convex/react"
import { renderToString } from "react-dom/server"
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router"
import { appRoutes } from "@/app/app-routes"
import { routes } from "@/app/routes"
import { absoluteUrl, getSeo, headTags, indexablePaths, projectSlug } from "@/app/seo"
import { convex } from "@/convex"
import {
  preloadedElementId,
  PreloadedProvider,
  preloadKey,
  projectsPageSize,
  type Preloaded,
} from "@/lib/public-query"
import { visitPath } from "@/lib/visit"
import { recordVisit, type NetlifyContext } from "@/record-visit"
import { api } from "../convex/_generated/api"
import template from "../dist/index.html?raw"

const queries = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL, {
  fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }),
})
const { query: matchRoutes, dataRoutes } = createStaticHandler(appRoutes)

// Browsers revalidate. Netlify's CDN serves its copy for a minute, then refreshes it in the
// background, so edits in the admin reach the HTML without a deploy. Deploys clear it.
const cached = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "Netlify-CDN-Cache-Control": "public, durable, max-age=60, stale-while-revalidate=3600",
}
const uncached = { "Cache-Control": "no-store" }
const html = { "Content-Type": "text/html; charset=utf-8" }

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
// Keeps "</script>" inside data from ending the element.
const escapeJson = (value: string) => value.replaceAll("<", String.raw`\u003c`)

function renderHead(seo: ReturnType<typeof getSeo>) {
  return headTags(seo)
    .map(({ tag, attributes, text }) => {
      const list = Object.entries(attributes)
        .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
        .join("")
      if (text === undefined) return `<${tag} data-seo${list} />`
      return `<${tag} data-seo${list}>${tag === "script" ? escapeJson(text) : escapeHtml(text)}</${tag}>`
    })
    .join("\n    ")
}

function page(seo: ReturnType<typeof getSeo>, body = "", preloaded: Preloaded = {}) {
  // Function replacements, because content may contain "$&" and similar patterns.
  return template
    .replace(/<!--seo-start-->[\s\S]*<!--seo-end-->/, () => renderHead(seo))
    .replace("<!--app-html-->", () => body)
    .replace(
      "<!--app-data-->",
      () =>
        `<script type="application/json" id="${preloadedElementId}">${escapeJson(JSON.stringify(preloaded))}</script>`,
    )
}

async function allProjects() {
  const projects = []
  let cursor: string | null = null
  let done = false

  while (!done) {
    // Each page needs the previous page's cursor.
    // oxlint-disable-next-line no-await-in-loop
    const result: Awaited<ReturnType<typeof projectsPage>> = await projectsPage(cursor)
    projects.push(...result.page)
    cursor = result.continueCursor
    done = result.isDone
  }

  return projects
}

const projectsPage = (cursor: string | null) =>
  queries.query(api.projects.all, { paginationOpts: { numItems: projectsPageSize, cursor } })

async function sitemap() {
  const entries = [
    ...indexablePaths.map((path) => ({ path, updatedAt: undefined })),
    ...(await allProjects()).map(({ slug, updatedAt }) => ({
      path: routes.project(slug),
      updatedAt,
    })),
  ]
  const urls = entries.map(({ path, updatedAt }) => {
    const lastmod = updatedAt ? `<lastmod>${new Date(updatedAt).toISOString()}</lastmod>` : ""
    return `  <url><loc>${escapeHtml(absoluteUrl(path))}</loc>${lastmod}</url>`
  })

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`
}

async function preload(pathname: string): Promise<Preloaded> {
  const slug = projectSlug(pathname)

  if (slug)
    return {
      [preloadKey(api.projects.single, { slug })]: await queries.query(api.projects.single, {
        slug,
      }),
    }
  if (pathname === routes.work)
    return { [preloadKey(api.projects.all, {})]: (await projectsPage(null)).page }
  if (pathname === routes.home || pathname === routes.approach)
    return {
      [preloadKey(api.projects.featured, {})]: await queries.query(api.projects.featured, {}),
    }

  return {}
}

async function renderPage(pathname: string) {
  const [preloaded, context] = await Promise.all([
    preload(pathname),
    matchRoutes(new Request(absoluteUrl(pathname))),
  ])
  if (context instanceof Response) return context

  const slug = projectSlug(pathname)
  const project = slug
    ? (preloaded[preloadKey(api.projects.single, { slug })] as Parameters<typeof getSeo>[1])
    : undefined
  const seo = getSeo(pathname, project)
  const body = renderToString(
    <ConvexProvider client={convex}>
      <PreloadedProvider value={preloaded}>
        <StaticRouterProvider
          router={createStaticRouter(dataRoutes, context)}
          context={context}
          hydrate={false}
        />
      </PreloadedProvider>
    </ConvexProvider>,
  )

  return seo.noIndex
    ? new Response(page(seo, body, preloaded), {
        status: 404,
        headers: { ...html, ...cached, "Netlify-CDN-Cache-Control": "public, max-age=60" },
      })
    : new Response(page(seo, body, preloaded), { headers: { ...html, ...cached } })
}

// Shown while a client rendered page downloads its code. It looks like the admin's own message.
const loading = renderToString(
  <output
    data-loading
    className="flex min-h-svh items-center justify-center text-sm text-muted-foreground"
  >
    One moment…
  </output>,
)

const isPrivate = (pathname: string) =>
  pathname === routes.login ||
  pathname === routes.signup ||
  pathname === routes.admin ||
  pathname.startsWith(`${routes.admin}/`)

async function respond(request: Request, context?: NetlifyContext) {
  if (request.method === "POST" && new URL(request.url).pathname === visitPath)
    return await recordVisit(queries, request, context)
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } })

  const { pathname, search } = new URL(request.url)

  // One URL per page: lowercase, single slashes, no trailing slash.
  const normalized =
    pathname
      .toLowerCase()
      .replace(/\/{2,}/g, "/")
      .replace(/\/index\.html$/, "/")
      .replace(/(?<=.)\/$/, "") || "/"
  if (normalized !== pathname)
    return new Response(null, { status: 301, headers: { Location: `${normalized}${search}` } })

  // The admin and sign-in pages stay client rendered.
  if (isPrivate(pathname))
    return new Response(
      page(getSeo(pathname.startsWith(routes.admin) ? routes.admin : pathname), loading),
      {
        headers: { ...html, ...uncached, "X-Robots-Tag": "noindex, nofollow" },
      },
    )

  try {
    if (pathname === "/sitemap.xml")
      return new Response(await sitemap(), {
        headers: { ...cached, "Content-Type": "application/xml; charset=utf-8" },
      })
    return await renderPage(pathname)
  } catch (error) {
    // Visitors still get the working app. The status tells crawlers to come back later.
    console.error(`Could not render ${pathname}`, error)
    const seo = { ...getSeo(pathname), title: "Briggs Davis", noIndex: false }
    return new Response(page(seo), {
      status: 503,
      headers: { ...html, ...uncached, "Retry-After": "120" },
    })
  }
}

export default async function handler(request: Request, context?: NetlifyContext) {
  const response = await respond(request, context)
  return request.method === "HEAD" ? new Response(null, response) : response
}
