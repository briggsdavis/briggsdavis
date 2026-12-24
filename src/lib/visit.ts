import { routes } from "@/app/routes"

export const visitPath = "/api/visit"

type Vitals = Partial<Record<"lcp" | "inp" | "cls" | "fcp" | "ttfb", number>>
type VisitEvent =
  | {
      type: "view"
      id: string
      path: string
      referrer?: string
      source?: string
      medium?: string
      campaign?: string
      click?: "google" | "facebook" | "bing"
      touch: boolean
    }
  | { type: "leave"; id: string; seconds: number; scroll: number }
  | { type: "vitals"; id: string; vitals: Vitals }
  | { type: "inquiry"; id: string }

const isPublic = (path: string) =>
  path !== routes.login &&
  path !== routes.signup &&
  path !== routes.admin &&
  !path.startsWith(`${routes.admin}/`)

function send(event: VisitEvent) {
  const body = JSON.stringify(event)
  // Beacons are still delivered while the page is closing.
  if (!navigator.sendBeacon(visitPath, body))
    void fetch(visitPath, { method: "POST", body, keepalive: true }).catch(() => undefined)
}

/** Where the visitor came from. Only the first page after loading the site has this. */
function arrival() {
  const params = new URLSearchParams(window.location.search)
  const referrer = document.referrer
  const external = referrer && new URL(referrer).host !== window.location.host

  return {
    referrer: external ? referrer.slice(0, 500) : undefined,
    source: params.get("utm_source") ?? params.get("ref") ?? undefined,
    medium: params.get("utm_medium") ?? undefined,
    campaign: params.get("utm_campaign") ?? undefined,
    click: params.has("gclid")
      ? ("google" as const)
      : params.has("msclkid")
        ? ("bing" as const)
        : params.has("fbclid")
          ? ("facebook" as const)
          : undefined,
  }
}

// These describe loading the site, so they belong to the first page only.
async function measureLoading(id: string) {
  const { onCLS, onFCP, onINP, onLCP, onTTFB } = await import("web-vitals")
  let vitals: Vitals = {}
  let queued = false

  const add = (name: keyof Vitals) => (metric: { value: number }) => {
    vitals[name] = metric.value
    if (queued) return
    queued = true
    const flush = () => {
      if (!queued) return
      queued = false
      send({ type: "vitals", id, vitals })
      vitals = {}
    }
    // Results that arrive while the page closes have no time to wait for others.
    if (document.visibilityState === "hidden") queueMicrotask(flush)
    else {
      setTimeout(flush, 5000)
      document.addEventListener("visibilitychange", () => queueMicrotask(flush), { once: true })
    }
  }

  onLCP(add("lcp"))
  onINP(add("inp"))
  onCLS(add("cls"))
  onFCP(add("fcp"))
  onTTFB(add("ttfb"))
}

let currentView: string | undefined
let arrived = false

/** Counts a page view. Call the result when the visitor moves to another page. */
export function startView(path: string) {
  const first = !arrived
  const from = first ? arrival() : {}
  arrived = true
  if (!isPublic(path)) return undefined

  const id = crypto.randomUUID()
  let visibleSince = document.visibilityState === "visible" ? performance.now() : undefined
  let visible = 0
  let scroll = 0
  currentView = id
  send({ type: "view", id, path, touch: navigator.maxTouchPoints > 1, ...from })
  if (first) void measureLoading(id).catch(() => undefined)

  function measureScroll() {
    const reached = window.scrollY + window.innerHeight
    scroll = Math.max(scroll, Math.min(1, reached / document.documentElement.scrollHeight))
  }

  function pause() {
    if (visibleSince === undefined) return
    visible += performance.now() - visibleSince
    visibleSince = undefined
    send({ type: "leave", id, seconds: visible / 1000, scroll })
  }

  function onVisibility() {
    if (document.visibilityState === "hidden") pause()
    else visibleSince ??= performance.now()
  }

  // Pages load their content after the address changes, and are short until then.
  const settled = setTimeout(measureScroll, 2000)
  window.addEventListener("scroll", measureScroll, { passive: true })
  window.addEventListener("pagehide", pause)
  window.addEventListener("pageshow", onVisibility)
  document.addEventListener("visibilitychange", onVisibility)

  return () => {
    clearTimeout(settled)
    window.removeEventListener("scroll", measureScroll)
    window.removeEventListener("pagehide", pause)
    window.removeEventListener("pageshow", onVisibility)
    document.removeEventListener("visibilitychange", onVisibility)
    pause()
    currentView = undefined
  }
}

export function reportInquiry() {
  if (currentView) send({ type: "inquiry", id: currentView })
}
