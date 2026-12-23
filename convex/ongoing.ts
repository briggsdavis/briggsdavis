import { ConvexError, v } from "convex/values"
import type { Id } from "./_generated/dataModel"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import { maxSteps, maxStepTitle, moveStep } from "./model/steps"
import schema from "./schema"

const maxProjects = 200
const ongoing = schema.doc("ongoing")

function validateDetails(args: { title: string; finishDate: string }) {
  const title = args.title.trim()
  if (!title || title.length > 120) throw new ConvexError("Enter a title under 120 characters.")

  const date = new Date(`${args.finishDate}T00:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(args.finishDate) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== args.finishDate
  ) {
    throw new ConvexError("Enter a valid finish date.")
  }

  return { title, finishDate: args.finishDate }
}

function newStep(value: string) {
  const title = value.trim()
  if (!title || title.length > maxStepTitle)
    throw new ConvexError(`Enter a step under ${maxStepTitle} characters.`)

  return { id: crypto.randomUUID(), title, done: false }
}

async function getProject(ctx: MutationCtx, id: Id<"ongoing">) {
  await requireAdmin(ctx)

  const project = await ctx.db.get("ongoing", id)
  if (!project) throw new ConvexError("Project not found.")

  return project
}

export const list = query({
  args: {},
  returns: v.array(ongoing),
  handler: async (ctx) => {
    await requireAdmin(ctx)

    return await ctx.db.query("ongoing").withIndex("by_finishDate").take(maxProjects)
  },
})

export const create = mutation({
  args: { ...ongoing.pick("title", "kind", "finishDate").fields, steps: v.array(v.string()) },
  returns: v.id("ongoing"),
  handler: async (ctx, { kind, steps, ...details }) => {
    await requireAdmin(ctx)

    if (steps.length > maxSteps) throw new ConvexError(`Use up to ${maxSteps} steps.`)
    if ((await ctx.db.query("ongoing").take(maxProjects)).length === maxProjects)
      throw new ConvexError(`Delete a project first. The limit is ${maxProjects}.`)

    return await ctx.db.insert("ongoing", {
      ...validateDetails(details),
      kind,
      steps: steps.map(newStep),
    })
  },
})

export const update = mutation({
  args: { id: v.id("ongoing"), title: v.string(), finishDate: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, ...details }) => {
    await getProject(ctx, id)
    await ctx.db.patch("ongoing", id, validateDetails(details))

    return null
  },
})

export const remove = mutation({
  args: { id: v.id("ongoing") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx)

    if (await ctx.db.get("ongoing", id)) await ctx.db.delete("ongoing", id)

    return null
  },
})

export const addStep = mutation({
  args: { id: v.id("ongoing"), title: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, title }) => {
    const { steps } = await getProject(ctx, id)
    if (steps.length >= maxSteps) throw new ConvexError(`Use up to ${maxSteps} steps.`)
    await ctx.db.patch("ongoing", id, { steps: [...steps, newStep(title)] })

    return null
  },
})

export const setStepDone = mutation({
  args: { id: v.id("ongoing"), stepId: v.string(), done: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, stepId, done }) => {
    const { steps } = await getProject(ctx, id)
    await ctx.db.patch("ongoing", id, {
      steps: steps.map((step) => (step.id === stepId ? { ...step, done } : step)),
    })

    return null
  },
})

export const reorderStep = mutation({
  args: { id: v.id("ongoing"), stepId: v.string(), to: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, stepId, to }) => {
    const { steps } = await getProject(ctx, id)
    const index = Math.min(steps.length - 1, Math.max(0, Math.trunc(to)))
    await ctx.db.patch("ongoing", id, { steps: moveStep(steps, stepId, index) })

    return null
  },
})

export const removeStep = mutation({
  args: { id: v.id("ongoing"), stepId: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, stepId }) => {
    const { steps } = await getProject(ctx, id)
    await ctx.db.patch("ongoing", id, { steps: steps.filter((step) => step.id !== stepId) })

    return null
  },
})
