// Renders every public page, the sitemap and 404s. Built by `bun run build`.
export { default } from "../../dist-server/entry-server.js"

export const config = {
  path: "/*",
  excludedPath: ["/assets/*", "/brand/*", "/robots.txt", "/.netlify/*"],
}
