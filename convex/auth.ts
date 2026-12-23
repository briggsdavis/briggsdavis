import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials"
import { convexAuth, createAccount, retrieveAccount } from "@convex-dev/auth/server"
import { ConvexError } from "convex/values"
import { Scrypt } from "lucia"
import { adminProfile } from "./model/admin"

const provider = "password"

// The library's Password provider runs scrypt inside a mutation, which can exceed Convex's
// one second limit. Here scrypt runs in the signIn action, and the mutation only stores or
// compares the finished hash. The hash format is the same as the Password provider's.
const passwordProvider = ConvexCredentials({
  id: provider,

  async authorize(params, ctx) {
    const { email } = adminProfile(params)
    const { flow, password } = params
    if (typeof password !== "string") throw new ConvexError("Enter your password.")

    if (flow === "signUp") {
      if (password.length < 8) {
        throw new ConvexError("Use a password with at least 8 characters.")
      }

      const secret = await new Scrypt().hash(password)
      const { user } = await createAccount(ctx, {
        provider,
        account: { id: email, secret },
        profile: { email },
      })
      return { userId: user._id }
    }

    if (flow === "signIn") {
      const { account } = await retrieveAccount(ctx, { provider, account: { id: email } })
      const hash = typeof account.secret === "string" ? account.secret : ""
      const valid = await new Scrypt().verify(hash, password)

      // Failures still go through the mutation, which counts them towards the rate limit.
      const { user } = await retrieveAccount(ctx, {
        provider,
        account: { id: email, secret: valid ? hash : "" },
      })
      return { userId: user._id }
    }

    throw new ConvexError("Unknown sign-in method.")
  },

  crypto: {
    hashSecret: async (hash) => hash,
    verifySecret: async (hash, storedHash) => hash !== "" && hash === storedHash,
  },
})

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [passwordProvider],
})
