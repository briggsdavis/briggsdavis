// Answers for files that do not exist. The long caching in netlify.toml would otherwise cover
// these answers too, and hide a file that comes back when a change is undone.
export default () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } })

export const config = { path: "/assets/*", preferStatic: true }
