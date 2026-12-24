import { ConvexError, v } from "convex/values"
import type { Doc, Id } from "./_generated/dataModel"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import {
  changeKind,
  createStep,
  maxSteps,
  maxStepTitle,
  moveStep,
  withPhases,
  type Phase,
} from "./model/steps"
import schema from "./schema"

const maxProjects = 200
const ongoing = schema.doc("ongoing")
const phase = v.union(v.literal("contract"), v.literal("build"), v.literal("check"))
const status = v.union(v.literal("active"), v.literal("pipeline"))
const step = v.object({ id: v.string(), title: v.string(), done: v.boolean(), phase })

function validateDetails(args: { title: string; finishDate?: string }) {
  const title = args.title.trim()
  if (!title || title.length > 120) throw new ConvexError("Enter a title under 120 characters.")

  if (args.finishDate === undefined) return { title, finishDate: undefined }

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

function newStep(value: string, stepPhase: Phase) {
  const title = value.trim()
  if (!title || title.length > maxStepTitle)
    throw new ConvexError(`Enter a step under ${maxStepTitle} characters.`)

  return createStep(title, stepPhase)
}

const normalize = (project: Doc<"ongoing">) => ({
  ...project,
  status: project.status ?? ("active" as const),
  steps: withPhases(project.steps),
})

async function getProject(ctx: MutationCtx, id: Id<"ongoing">) {
  await requireAdmin(ctx)

  const project = await ctx.db.get("ongoing", id)
  if (!project) throw new ConvexError("Project not found.")

  return normalize(project)
}

export const list = query({
  args: {},
  returns: v.array(v.object({ ...ongoing.fields, status, steps: v.array(step) })),
  handler: async (ctx) => {
    await requireAdmin(ctx)

    const projects = await ctx.db.query("ongoing").withIndex("by_finishDate").take(maxProjects)
    // The index puts projects without a date first. They belong last.
    return [
      ...projects.filter((project) => project.finishDate),
      ...projects.filter((project) => !project.finishDate),
    ].map(normalize)
  },
})

export const create = mutation({
  args: {
    ...ongoing.pick("title", "kind", "finishDate").fields,
    status,
    steps: v.array(step.pick("title", "phase")),
  },
  returns: v.id("ongoing"),
  handler: async (ctx, { kind, status: projectStatus, steps, ...details }) => {
    await requireAdmin(ctx)

    if (steps.length > maxSteps) throw new ConvexError(`Use up to ${maxSteps} steps.`)
    if ((await ctx.db.query("ongoing").take(maxProjects)).length === maxProjects)
      throw new ConvexError(`Delete a project first. The limit is ${maxProjects}.`)

    return await ctx.db.insert("ongoing", {
      ...validateDetails(details),
      kind,
      status: projectStatus,
      steps: withPhases(steps.map((item) => newStep(item.title, item.phase))),
    })
  },
})

export const update = mutation({
  args: { id: v.id("ongoing"), ...ongoing.pick("title", "kind", "finishDate").fields },
  returns: v.null(),
  handler: async (ctx, { id, kind, ...details }) => {
    const project = await getProject(ctx, id)
    const steps =
      kind === project.kind ? project.steps : changeKind(project.steps, project.kind, kind)
    if (steps.length > maxSteps)
      throw new ConvexError(`Remove some steps first. The limit is ${maxSteps}.`)
    await ctx.db.patch("ongoing", id, { ...validateDetails(details), kind, steps })

    return null
  },
})

export const setStatus = mutation({
  args: { id: v.id("ongoing"), status },
  returns: v.null(),
  handler: async (ctx, args) => {
    await getProject(ctx, args.id)
    await ctx.db.patch("ongoing", args.id, { status: args.status })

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
  args: { id: v.id("ongoing"), title: v.string(), phase },
  returns: v.null(),
  handler: async (ctx, { id, title, phase: stepPhase }) => {
    const { steps } = await getProject(ctx, id)
    if (steps.length >= maxSteps) throw new ConvexError(`Use up to ${maxSteps} steps.`)
    await ctx.db.patch("ongoing", id, {
      steps: withPhases([...steps, newStep(title, stepPhase)]),
    })

    return null
  },
})

export const setStepDone = mutation({
  args: { id: v.id("ongoing"), stepId: v.string(), done: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, stepId, done }) => {
    const { steps } = await getProject(ctx, id)
    await ctx.db.patch("ongoing", id, {
      steps: steps.map((item) => (item.id === stepId ? { ...item, done } : item)),
    })

    return null
  },
})

export const reorderStep = mutation({
  args: { id: v.id("ongoing"), stepId: v.string(), phase, to: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, stepId, phase: stepPhase, to }) => {
    const { steps } = await getProject(ctx, id)
    const index = Math.max(0, Math.trunc(to))
    await ctx.db.patch("ongoing", id, { steps: moveStep(steps, stepId, stepPhase, index) })

    return null
  },
})

export const removeStep = mutation({
  args: { id: v.id("ongoing"), stepId: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, stepId }) => {
    const { steps } = await getProject(ctx, id)
    await ctx.db.patch("ongoing", id, { steps: steps.filter((item) => item.id !== stepId) })

    return null
  },
})
