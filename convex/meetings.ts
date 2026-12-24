import { ConvexError, v } from "convex/values"
import type { Id } from "./_generated/dataModel"
import { mutation, query, type MutationCtx } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import schema from "./schema"

const maxMeetings = 1000
const maxSections = 100
const maxContent = 200_000
const meeting = schema.doc("meetings")

function validateTitle(value: string) {
  const title = value.trim()
  if (!title || title.length > 160) throw new ConvexError("Enter a title under 160 characters.")
  return title
}

function validateDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new ConvexError("Enter a valid date.")
  return value
}

function validateContent(value: string) {
  if (value.length > maxContent)
    throw new ConvexError("This section is too long. Split it into two sections.")
  try {
    if (JSON.parse(value).type === "doc") return value
  } catch {
    // Reported below.
  }
  throw new ConvexError("Could not read this section’s text.")
}

async function getMeeting(ctx: MutationCtx, id: Id<"meetings">) {
  await requireAdmin(ctx)
  const found = await ctx.db.get("meetings", id)
  if (!found) throw new ConvexError("Meeting not found.")
  return found
}

async function getSection(ctx: MutationCtx, id: Id<"meetingSections">) {
  await requireAdmin(ctx)
  const section = await ctx.db.get("meetingSections", id)
  if (!section) throw new ConvexError("Section not found.")
  return { section, parent: await getMeeting(ctx, section.meeting) }
}

export const list = query({
  args: {},
  returns: v.array(meeting),
  handler: async (ctx) => {
    await requireAdmin(ctx)
    return await ctx.db.query("meetings").withIndex("by_rank").take(maxMeetings)
  },
})

export const get = query({
  // A string, so a mistyped address shows "not found" instead of failing.
  args: { id: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      ...meeting.omit("sections").fields,
      sections: v.array(
        v.object({ id: v.id("meetingSections"), title: v.string(), content: v.string() }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    await requireAdmin(ctx)

    const id = ctx.db.normalizeId("meetings", args.id)
    const found = id && (await ctx.db.get("meetings", id))
    if (!found) return null

    const sections = await Promise.all(
      found.sections.map(async (section) => ({
        ...section,
        content: (await ctx.db.get("meetingSections", section.id))?.content ?? "",
      })),
    )
    return { ...found, sections }
  },
})

export const create = mutation({
  args: { title: v.string(), date: v.string() },
  returns: v.id("meetings"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx)

    const meetings = await ctx.db.query("meetings").withIndex("by_rank").take(maxMeetings)
    if (meetings.length === maxMeetings)
      throw new ConvexError(`Delete a meeting first. The limit is ${maxMeetings}.`)

    return await ctx.db.insert("meetings", {
      title: validateTitle(args.title),
      date: validateDate(args.date),
      rank: (meetings[0]?.rank ?? 0) - 1,
      sections: [],
    })
  },
})

export const update = mutation({
  args: { id: v.id("meetings"), title: v.string(), date: v.string() },
  returns: v.null(),
  handler: async (ctx, { id, title, date }) => {
    await getMeeting(ctx, id)
    await ctx.db.patch("meetings", id, { title: validateTitle(title), date: validateDate(date) })
    return null
  },
})

export const remove = mutation({
  args: { id: v.id("meetings") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx)

    const found = await ctx.db.get("meetings", id)
    if (!found) return null
    await Promise.all(found.sections.map((section) => ctx.db.delete("meetingSections", section.id)))
    await ctx.db.delete("meetings", id)
    return null
  },
})

/** Moves a meeting to just before or after another one, which also works in a filtered list. */
export const move = mutation({
  args: { id: v.id("meetings"), target: v.id("meetings"), after: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, target, after }) => {
    const moved = await getMeeting(ctx, id)
    if (id === target) return null

    const meetings = await ctx.db.query("meetings").withIndex("by_rank").take(maxMeetings)
    const others = meetings.filter((item) => item._id !== id)
    const index = others.findIndex((item) => item._id === target)
    if (index === -1) throw new ConvexError("Meeting not found.")
    others.splice(after ? index + 1 : index, 0, moved)

    await Promise.all(
      others.map((item, rank) =>
        item.rank === rank ? undefined : ctx.db.patch("meetings", item._id, { rank }),
      ),
    )
    return null
  },
})

export const addSection = mutation({
  args: { meeting: v.id("meetings"), title: v.string(), content: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { sections } = await getMeeting(ctx, args.meeting)
    if (sections.length >= maxSections) throw new ConvexError(`Use up to ${maxSections} sections.`)

    const title = validateTitle(args.title)
    const id = await ctx.db.insert("meetingSections", {
      meeting: args.meeting,
      content: validateContent(args.content),
    })
    await ctx.db.patch("meetings", args.meeting, { sections: [...sections, { id, title }] })
    return null
  },
})

export const updateSection = mutation({
  args: { id: v.id("meetingSections"), title: v.string(), content: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { parent } = await getSection(ctx, args.id)
    const title = validateTitle(args.title)
    await ctx.db.patch("meetingSections", args.id, { content: validateContent(args.content) })
    await ctx.db.patch("meetings", parent._id, {
      sections: parent.sections.map((item) => (item.id === args.id ? { ...item, title } : item)),
    })
    return null
  },
})

export const removeSection = mutation({
  args: { id: v.id("meetingSections") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const { parent } = await getSection(ctx, id)
    await ctx.db.patch("meetings", parent._id, {
      sections: parent.sections.filter((item) => item.id !== id),
    })
    await ctx.db.delete("meetingSections", id)
    return null
  },
})

export const moveSection = mutation({
  args: { id: v.id("meetingSections"), to: v.number() },
  returns: v.null(),
  handler: async (ctx, { id, to }) => {
    const { parent } = await getSection(ctx, id)
    const moved = parent.sections.find((item) => item.id === id)
    if (!moved) return null

    const sections = parent.sections.filter((item) => item.id !== id)
    sections.splice(Math.max(0, Math.trunc(to)), 0, moved)
    await ctx.db.patch("meetings", parent._id, { sections })
    return null
  },
})
