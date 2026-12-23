import { paginationOptsValidator, paginationResultValidator } from "convex/server"
import { ConvexError, v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import schema from "./schema"

const resource = schema.doc("resources")
const fields = resource.pick("title", "content").fields

function validateResource(args: { title: string; content: string }) {
  const title = args.title.trim()
  if (!title || title.length > 120) throw new ConvexError("Enter a title under 120 characters.")
  if (!args.content.trim() || args.content.length > 50000)
    throw new ConvexError("Enter content under 50,000 characters.")

  // Content is copied verbatim, so its whitespace is kept.
  return { title, content: args.content }
}

export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(resource),
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx)

    return await ctx.db.query("resources").order("desc").paginate(paginationOpts)
  },
})

export const create = mutation({
  args: fields,
  returns: v.id("resources"),
  handler: async (ctx, args) => {
    await requireAdmin(ctx)

    return await ctx.db.insert("resources", validateResource(args))
  },
})

export const update = mutation({
  args: { id: v.id("resources"), ...fields },
  returns: v.null(),
  handler: async (ctx, { id, ...args }) => {
    await requireAdmin(ctx)

    if (!(await ctx.db.get("resources", id))) throw new ConvexError("Resource not found.")
    await ctx.db.patch("resources", id, validateResource(args))

    return null
  },
})

export const remove = mutation({
  args: { id: v.id("resources") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx)

    if (await ctx.db.get("resources", id)) await ctx.db.delete("resources", id)

    return null
  },
})
