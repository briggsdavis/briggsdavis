import authPassword from "@convex-dev/auth/components/password/convex.config"
import authUsername from "@convex-dev/auth/components/username/convex.config"
import auth from "@convex-dev/auth/convex.config"
import { defineApp } from "convex/server"
import { v } from "convex/values"

const app = defineApp({ env: { ADMIN_EMAILS: v.optional(v.string()) } })

app.use(auth)
app.use(authPassword)
app.use(authUsername)

export default app
