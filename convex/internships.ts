import { ConvexError, v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireAdmin } from "./model/admin"
import { canEditInternships, maxInternships, requireInternshipEditor } from "./model/internships"
import schema from "./schema"

const internship = schema.doc("internships")
const editable = internship.omit("_id", "_creationTime").partial()

function validateDate(value: string) {
  if (value === "") return value
  const date = new Date(`${value}T00:00:00Z`)
  if (
    !/^20\d\d-\d\d-\d\d$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new ConvexError("Enter a date between 2000 and 2099.")
  return value
}

function validateText(value: string) {
  const text = value.trim()
  if (text.length > 200) throw new ConvexError("Keep it under 200 characters.")
  return text
}

function validateLink(value: string) {
  const text = value.trim()
  if (text === "") return text
  const link = /^https?:\/\//i.test(text) ? text : `https://${text}`
  if (link.length > 2000 || !URL.canParse(link))
    throw new ConvexError("Enter a link such as https://example.com/job.")
  return link
}

export const list = query({
  args: {},
  returns: v.object({ canEdit: v.boolean(), internships: v.array(internship) }),
  handler: async (ctx) => {
    await requireAdmin(ctx)

    return {
      canEdit: await canEditInternships(ctx),
      internships: await ctx.db.query("internships").take(maxInternships),
    }
  },
})

/** Adds an empty row, which is then filled in cell by cell. */
export const create = mutation({
  args: {},
  returns: v.id("internships"),
  handler: async (ctx) => {
    await requireInternshipEditor(ctx)

    const existing = await ctx.db.query("internships").take(maxInternships)
    if (existing.length === maxInternships)
      throw new ConvexError(`The list is full at ${maxInternships} internships.`)

    return await ctx.db.insert("internships", {
      company: "",
      location: "",
      role: "",
      deadline: "",
      start: "",
      end: "",
      link: "",
      sent: false,
      housing: "unknown",
    })
  },
})

export const update = mutation({
  args: { id: v.id("internships"), changes: editable },
  returns: v.null(),
  handler: async (ctx, { id, changes }) => {
    await requireInternshipEditor(ctx)
    if (!(await ctx.db.get("internships", id))) throw new ConvexError("Internship not found.")

    const valid = { ...changes }
    for (const key of ["company", "location", "role"] as const)
      if (valid[key] !== undefined) valid[key] = validateText(valid[key])
    for (const key of ["deadline", "start", "end"] as const)
      if (valid[key] !== undefined) valid[key] = validateDate(valid[key])
    if (valid.link !== undefined) valid.link = validateLink(valid.link)
    await ctx.db.patch("internships", id, valid)

    return null
  },
})

export const remove = mutation({
  args: { id: v.id("internships") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    await requireInternshipEditor(ctx)
    if (await ctx.db.get("internships", id)) await ctx.db.delete("internships", id)

    return null
  },
})
