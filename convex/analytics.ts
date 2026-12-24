import { v, type Infer } from "convex/values"
import type { Doc } from "./_generated/dataModel"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import { classifySource, describeClient, isBot, isPublicPath } from "./model/visits"

const maxViews = 200
const maxSamples = 2000
// Enough for a two week report to stay well inside Convex's read limits.
const maxVisits = 5000
const visitGap = 30 * 60 * 1000
const dayLength = 24 * 60 * 60 * 1000

const vitals = v.object({
  lcp: v.optional(v.number()),
  inp: v.optional(v.number()),
  cls: v.optional(v.number()),
  fcp: v.optional(v.number()),
  ttfb: v.optional(v.number()),
})

const event = v.union(
  v.object({
    type: v.literal("view"),
    id: v.string(),
    path: v.string(),
    referrer: v.optional(v.string()),
    source: v.optional(v.string()),
    medium: v.optional(v.string()),
    campaign: v.optional(v.string()),
    click: v.optional(v.union(v.literal("google"), v.literal("facebook"), v.literal("bing"))),
    touch: v.boolean(),
  }),
  v.object({ type: v.literal("leave"), id: v.string(), seconds: v.number(), scroll: v.number() }),
  v.object({ type: v.literal("vitals"), id: v.string(), vitals }),
  v.object({ type: v.literal("inquiry"), id: v.string() }),
)

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10)
const between = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min
const short = (value: string | undefined) => value?.trim().slice(0, 100) || undefined

function hostname(value: string | undefined) {
  if (!value) return undefined
  try {
    return new URL(value).hostname.slice(0, 100) || undefined
  } catch {
    return undefined
  }
}

async function saltFor(ctx: MutationCtx, now: number) {
  const day = dayOf(now)
  const saved = await ctx.db
    .query("visitSalts")
    .withIndex("by_day", (q) => q.eq("day", day))
    .unique()
  if (saved) return saved.salt

  const salt = crypto.randomUUID() + crypto.randomUUID()
  await ctx.db.insert("visitSalts", { day, salt })
  // Without its salt, a hash can never be traced back to an address or matched to a later day.
  const expired = await ctx.db
    .query("visitSalts")
    .withIndex("by_day", (q) => q.lt("day", dayOf(now - dayLength)))
    .take(50)
  await Promise.all(expired.map(({ _id }) => ctx.db.delete("visitSalts", _id)))

  return salt
}

async function visitorHash(salt: string, ip: string, userAgent: string) {
  const bytes = new TextEncoder().encode(`${salt}|${ip}|${userAgent}`)
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))
  return Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

/**
 * Counts one event from the public site. Called by the site's own server, which adds the address,
 * browser and country. The address is only used for the hash and is never stored.
 */
export const record = mutation({
  args: {
    ip: v.string(),
    userAgent: v.string(),
    country: v.optional(v.string()),
    event,
  },
  returns: v.null(),
  handler: async (ctx, { ip, userAgent, country, event: item }) => {
    if (isBot(userAgent) || item.id.length > 64) return null

    const now = Date.now()
    const visitor = await visitorHash(await saltFor(ctx, now), ip, userAgent)
    const latest = (hash: string) =>
      ctx.db
        .query("visits")
        .withIndex("by_visitor", (q) => q.eq("visitor", hash))
        .order("desc")
        .first()

    let visit = await latest(visitor)
    // A visit that runs past midnight started under yesterday's hash.
    if (!visit) {
      const yesterday = await ctx.db
        .query("visitSalts")
        .withIndex("by_day", (q) => q.eq("day", dayOf(now - dayLength)))
        .unique()
      if (yesterday) {
        const previous = await latest(await visitorHash(yesterday.salt, ip, userAgent))
        if (previous && now - previous.lastSeenAt < visitGap) visit = previous
      }
    }

    if (item.type !== "view") {
      const known = visit?.views.some((view) => view.id === item.id)
      if (!visit || !known) return null

      const views = visit.views.map((view) => {
        if (view.id !== item.id) return view
        if (item.type === "leave")
          return {
            ...view,
            // Messages can arrive out of order, and both values only ever grow.
            seconds: Math.max(view.seconds ?? 0, between(item.seconds, 0, 3600)),
            scroll: Math.max(view.scroll ?? 0, between(item.scroll, 0, 1)),
          }
        if (item.type === "vitals")
          return {
            ...view,
            vitals: Object.fromEntries(
              Object.entries({ ...view.vitals, ...item.vitals }).map(([name, value]) => [
                name,
                between(value, 0, 120_000),
              ]),
            ),
          }
        return view
      })
      await ctx.db.patch("visits", visit._id, {
        views,
        lastSeenAt: now,
        inquired: visit.inquired || item.type === "inquiry",
      })
      return null
    }

    if (!item.path.startsWith("/") || item.path.length > 200) return null
    if (!isPublicPath(item.path)) return null
    const view = { id: item.id, path: item.path, at: now }

    if (visit && now - visit.lastSeenAt < visitGap) {
      const repeated = visit.views.some(({ id }) => id === item.id)
      if (!repeated && visit.views.length < maxViews)
        await ctx.db.patch("visits", visit._id, { views: [...visit.views, view], lastSeenAt: now })
      return null
    }

    const referrer = hostname(item.referrer)
    const campaign = {
      source: short(item.source),
      medium: short(item.medium),
      campaign: short(item.campaign),
    }
    await ctx.db.insert("visits", {
      visitor,
      day: dayOf(now),
      lastSeenAt: now,
      ...classifySource(referrer, campaign, item.click),
      referrer,
      medium: campaign.medium,
      campaign: campaign.campaign,
      country: country && /^[A-Z]{2}$/.test(country) ? country : undefined,
      ...describeClient(userAgent, item.touch),
      inquired: false,
      views: [view],
    })

    return null
  },
})

const count = v.object({
  name: v.string(),
  views: v.number(),
  visits: v.number(),
  inquiries: v.number(),
})
type Count = Infer<typeof count>
const samples = v.array(v.number())

const pageCount = v.object({
  name: v.string(),
  views: v.number(),
  visits: v.number(),
  // Totals over the views that were measured, for averages.
  measured: v.number(),
  seconds: v.number(),
  scroll: v.number(),
  lcp: samples,
})

/** Totals for a range of UTC days, ends included. Longer ranges are added up in the browser. */
export const report = query({
  args: { from: v.string(), to: v.string() },
  returns: v.object({
    days: v.array(
      v.object({
        day: v.string(),
        visits: v.number(),
        visitors: v.number(),
        bounces: v.number(),
        seconds: v.number(),
        inquiries: v.number(),
        // Page views in each UTC hour.
        hours: v.array(v.number()),
      }),
    ),
    counts: v.object({
      channels: v.array(count),
      sources: v.array(count),
      campaigns: v.array(count),
      landings: v.array(count),
      countries: v.array(count),
      devices: v.array(count),
      browsers: v.array(count),
      systems: v.array(count),
    }),
    pages: v.array(pageCount),
    vitals: v.object({
      lcp: samples,
      inp: samples,
      cls: samples,
      fcp: samples,
      ttfb: samples,
    }),
    // Whether there were too many visits to count them all.
    truncated: v.boolean(),
  }),
  handler: async (ctx, { from, to }) => {
    await requireAdmin(ctx)

    const visits = await ctx.db
      .query("visits")
      .withIndex("by_day", (q) => q.gte("day", from).lte("day", to))
      .take(maxVisits)

    const days = new Map<
      string,
      {
        day: string
        visits: number
        visitors: Set<string>
        bounces: number
        seconds: number
        inquiries: number
        hours: number[]
      }
    >()
    const pages = new Map<string, Infer<typeof pageCount>>()
    const measured = {
      lcp: [] as number[],
      inp: [] as number[],
      cls: [] as number[],
      fcp: [] as number[],
      ttfb: [] as number[],
    }

    for (const visit of visits) {
      const day = days.get(visit.day) ?? {
        day: visit.day,
        visits: 0,
        visitors: new Set<string>(),
        bounces: 0,
        seconds: 0,
        inquiries: 0,
        hours: Array.from({ length: 24 }, () => 0),
      }
      days.set(visit.day, day)
      day.visits += 1
      day.visitors.add(visit.visitor)
      day.bounces += visit.views.length === 1 && !visit.inquired ? 1 : 0
      day.inquiries += visit.inquired ? 1 : 0

      const seen = new Set<string>()
      for (const view of visit.views) {
        day.hours[new Date(view.at).getUTCHours()] += 1
        day.seconds += view.seconds ?? 0

        const page = pages.get(view.path) ?? {
          name: view.path,
          views: 0,
          visits: 0,
          measured: 0,
          seconds: 0,
          scroll: 0,
          lcp: [],
        }
        pages.set(view.path, page)
        page.views += 1
        if (!seen.has(view.path)) page.visits += 1
        seen.add(view.path)
        if (view.seconds !== undefined) {
          page.measured += 1
          page.seconds += view.seconds
          page.scroll += view.scroll ?? 0
        }

        for (const name of ["lcp", "inp", "cls", "fcp", "ttfb"] as const) {
          const value = view.vitals?.[name]
          if (value === undefined || measured[name].length === maxSamples) continue
          measured[name].push(value)
          if (name === "lcp") page.lcp.push(value)
        }
      }
    }

    const countBy = (key: (visit: Doc<"visits">) => string | undefined) => {
      const counts = new Map<string, Count>()
      for (const visit of visits) {
        const name = key(visit)
        if (name === undefined) continue
        const item = counts.get(name) ?? { name, views: 0, visits: 0, inquiries: 0 }
        counts.set(name, item)
        item.views += visit.views.length
        item.visits += 1
        item.inquiries += visit.inquired ? 1 : 0
      }
      return [...counts.values()].toSorted((a, b) => b.views - a.views).slice(0, 1000)
    }

    return {
      days: [...days.values()].map((day) => ({ ...day, visitors: day.visitors.size })),
      counts: {
        channels: countBy((visit) => visit.channel),
        sources: countBy((visit) => visit.source),
        campaigns: countBy((visit) => visit.campaign),
        landings: countBy((visit) => visit.views[0].path),
        countries: countBy((visit) => visit.country ?? ""),
        devices: countBy((visit) => visit.device),
        browsers: countBy((visit) => visit.browser),
        systems: countBy((visit) => visit.system),
      },
      pages: [...pages.values()].toSorted((a, b) => b.views - a.views).slice(0, 1000),
      vitals: measured,
      truncated: visits.length === maxVisits,
    }
  },
})

/** The day counting began, and how many people were active since a given time. */
export const overview = query({
  args: { since: v.number() },
  returns: v.object({ firstDay: v.union(v.string(), v.null()), active: v.number() }),
  handler: async (ctx, { since }) => {
    await requireAdmin(ctx)

    const first = await ctx.db.query("visits").withIndex("by_day").first()
    const recent = await ctx.db
      .query("visits")
      .withIndex("by_lastSeenAt", (q) => q.gte("lastSeenAt", since))
      .take(1000)

    return {
      firstDay: first?.day ?? null,
      active: new Set(recent.map(({ visitor }) => visitor)).size,
    }
  },
})
