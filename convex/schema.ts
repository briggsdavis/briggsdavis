import { authTables } from "@convex-dev/auth/server"
import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  ...authTables,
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
})
