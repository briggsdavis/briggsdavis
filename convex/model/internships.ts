import { getAuthUserId } from "@convex-dev/auth/server"
import { ConvexError } from "convex/values"
import { env, type MutationCtx, type QueryCtx } from "../_generated/server"

export const maxInternships = 500

/** Whether this is the one account allowed to change the internship list. Everyone else reads it. */
export async function canEditInternships(ctx: QueryCtx | MutationCtx) {
  const editor = env.INTERNSHIP_EDITOR_EMAIL?.trim().toLowerCase()
  const userId = await getAuthUserId(ctx)
  if (!editor || !userId) return false

  const user = await ctx.db.get("users", userId)
  return user?.email === editor
}

export async function requireInternshipEditor(ctx: MutationCtx) {
  if (!(await canEditInternships(ctx))) throw new ConvexError("Only Maxwell can edit this list.")
}
