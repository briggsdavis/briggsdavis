import type { SignUpResult } from "@convex-dev/auth/methods/username-password/server"
import { ConvexError, v } from "convex/values"
import { api } from "./_generated/api"
import { env, internalMutation, mutation } from "./_generated/server"

function isApproved(email: string) {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(email)
}

/** The only way to sign up. The email is the account's username. */
export const signUp = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (ctx, { username, password }): Promise<SignUpResult> => {
    const email = username.trim().toLowerCase()
    if (!isApproved(email)) throw new ConvexError("This email is not approved for admin access.")

    const approval = await ctx.db.insert("approvedSignUps", { email })
    const result: SignUpResult = await ctx.runMutation(api.auth.signUpWithUsernamePassword, {
      username: email,
      password,
    })
    if (result.status === "error") await ctx.db.delete("approvedSignUps", approval)

    return result
  },
})

// auth.signUpWithUsernamePassword has to be public, and does not tell this callback the email.
// Without an approval from signUp in the same transaction, this throws and undoes the sign-up.
export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    const approval = await ctx.db.query("approvedSignUps").first()
    if (!approval) throw new ConvexError("This email is not approved for admin access.")

    await ctx.db.delete("approvedSignUps", approval._id)
    return await ctx.db.insert("users", { email: approval.email })
  },
})
