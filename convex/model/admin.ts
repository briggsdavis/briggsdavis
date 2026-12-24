import { getAuthUserId } from "@convex-dev/auth/server"
import { ConvexError } from "convex/values"
import type { MutationCtx, QueryCtx } from "../_generated/server"

export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  if (!(await getAuthUserId(ctx))) throw new ConvexError("Log in to continue.")
}
