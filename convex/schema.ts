import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  users: defineTable({ email: v.string() }),
  // Emails cleared to sign up. A row only exists while its sign-up transaction runs.
  approvedSignUps: defineTable({ email: v.string() }),
  inquiries: defineTable({
    name: v.string(),
    email: v.string(),
    type: v.union(
      v.literal("A new website"),
      v.literal("A website redesign"),
      v.literal("A digital product"),
      v.literal("Something else"),
    ),
    idea: v.string(),
    archived: v.optional(v.literal(true)),
  }).index("by_archived", ["archived"]),
  projects: defineTable({
    slug: v.string(),
    title: v.string(),
    category: v.string(),
    summary: v.string(),
    featured: v.boolean(),
    cover: v.id("_storage"),
    url: v.optional(v.string()),
    content: v.string(),
    gallery: v.array(v.id("_storage")),
    // Set on every save. Missing on projects last saved before this field existed.
    updatedAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"])
    .index("by_featured", ["featured"]),
  ongoing: defineTable({
    title: v.string(),
    kind: v.union(v.literal("website"), v.literal("system"), v.literal("both")),
    // Missing on projects created before this field existed, which count as active.
    status: v.optional(v.union(v.literal("active"), v.literal("pipeline"))),
    // A calendar date, YYYY-MM-DD.
    finishDate: v.optional(v.string()),
    // Capped at maxSteps, so the ordered list can live on the document.
    steps: v.array(
      v.object({
        id: v.string(),
        title: v.string(),
        done: v.boolean(),
        // Missing on steps saved before phases existed. Read them through withPhases.
        phase: v.optional(v.union(v.literal("contract"), v.literal("build"), v.literal("check"))),
      }),
    ),
  }).index("by_finishDate", ["finishDate"]),
  resources: defineTable({
    title: v.string(),
    content: v.string(),
  }),
  // Everyone in the admin reads these, one account edits them. See canEditInternships.
  internships: defineTable({
    company: v.string(),
    location: v.string(),
    role: v.string(),
    // Calendar dates, YYYY-MM-DD, or empty while unknown.
    deadline: v.string(),
    start: v.string(),
    end: v.string(),
    link: v.string(),
    sent: v.boolean(),
    // Whether the internship covers housing. Ignored where housing is already sorted.
    housing: v.union(v.literal("unknown"), v.literal("covered"), v.literal("notCovered")),
  }),
  meetings: defineTable({
    title: v.string(),
    // A calendar date, YYYY-MM-DD.
    date: v.string(),
    // Position in the list, lowest first. Values are not consecutive.
    rank: v.number(),
    // Capped at maxSections. The text lives in meetingSections, so listing meetings stays light.
    sections: v.array(v.object({ id: v.id("meetingSections"), title: v.string() })),
  }).index("by_rank", ["rank"]),
  meetingSections: defineTable({
    meeting: v.id("meetings"),
    // A Tiptap document as JSON.
    content: v.string(),
  }),
  // One visit to the public site. Contains nothing that identifies a person.
  visits: defineTable({
    // A hash that cannot be linked across days. See visitorHash.
    visitor: v.string(),
    // The UTC day it started, YYYY-MM-DD.
    day: v.string(),
    lastSeenAt: v.number(),
    channel: v.string(),
    source: v.string(),
    referrer: v.optional(v.string()),
    medium: v.optional(v.string()),
    campaign: v.optional(v.string()),
    country: v.optional(v.string()),
    device: v.string(),
    browser: v.string(),
    system: v.string(),
    inquired: v.boolean(),
    // Capped at maxViews.
    views: v.array(
      v.object({
        id: v.string(),
        path: v.string(),
        at: v.number(),
        // Time the page was visible, and the furthest point reached from 0 to 1.
        // Missing until the visitor leaves the page.
        seconds: v.optional(v.number()),
        scroll: v.optional(v.number()),
        vitals: v.optional(
          v.object({
            lcp: v.optional(v.number()),
            inp: v.optional(v.number()),
            cls: v.optional(v.number()),
            fcp: v.optional(v.number()),
            ttfb: v.optional(v.number()),
          }),
        ),
      }),
    ),
  })
    .index("by_day", ["day"])
    .index("by_visitor", ["visitor", "lastSeenAt"])
    .index("by_lastSeenAt", ["lastSeenAt"]),
  // Random values mixed into visitor hashes. Only today's and yesterday's are kept.
  visitSalts: defineTable({ day: v.string(), salt: v.string() }).index("by_day", ["day"]),
})
