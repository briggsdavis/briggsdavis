import type { ConvexHttpClient } from "convex/browser"
import { api } from "../convex/_generated/api"

/** The parts of Netlify's function context used here. */
export type NetlifyContext = { ip?: string; geo?: { country?: { code?: string } } }

const respond = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } })

/** Passes a visit event from the browser to Convex, with what only the server can see. */
export async function recordVisit(
  client: ConvexHttpClient,
  request: Request,
  context: NetlifyContext | undefined,
) {
  const site = request.headers.get("sec-fetch-site")
  if (site && site !== "same-origin") return respond(403)

  let event
  try {
    const body = await request.text()
    if (body.length > 4000) return respond(413)
    event = JSON.parse(body)
  } catch {
    return respond(400)
  }

  // Cloudflare sits in front of Netlify, which would otherwise see Cloudflare's address.
  const { headers } = request
  try {
    await client.mutation(
      api.analytics.record,
      {
        ip: headers.get("cf-connecting-ip") ?? context?.ip ?? "",
        userAgent: (headers.get("user-agent") ?? "").slice(0, 500),
        country: headers.get("cf-ipcountry") ?? context?.geo?.country?.code,
        event,
      },
      { skipQueue: true },
    )
  } catch {
    // Without the error itself, which can contain the visitor's address.
    console.error("Could not record a visit")
    return respond(400)
  }

  return respond(204)
}
