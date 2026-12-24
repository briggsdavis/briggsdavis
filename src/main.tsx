// oxlint-disable import/no-unassigned-import
import { ConvexAuthProvider } from "@convex-dev/auth/react"
import { StrictMode } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { api } from "../convex/_generated/api"
import App from "./app.tsx"
import { scrollPositionsKey } from "./app/app-routes"
import { router } from "./app/router"
import { convex } from "./convex"
import { PreloadedProvider, readPreloaded } from "./lib/public-query"
import "@fontsource-variable/dm-sans/wght.css"
import "lenis/dist/lenis.css"
// import "@fontsource-variable/workbench"
import "./index.css"

const root = document.getElementById("root")!
const page = document.documentElement.classList

// The page's own code downloads after the app's. Until then the server HTML stays in place.
function routerReady() {
  return new Promise<void>((resolve) => {
    if (router.state.initialized) return resolve()
    const unsubscribe = router.subscribe(({ initialized }) => {
      if (!initialized) return
      unsubscribe()
      resolve()
    })
  })
}

function start() {
  // Private pages come with only a loading message, which the app replaces like a blank page.
  const hasServerPage = root.childElementCount > 0 && !root.querySelector("[data-loading]")

  // The page's code failed to download. The server HTML still reads and links work without it.
  if (router.state.errors && hasServerPage) {
    page.remove("app-loading")
    page.add("server-shown")
    return
  }

  const preloaded = readPreloaded()
  const shown = hasServerPage && page.contains("server-shown")
  const { scrollY } = window
  const { key } = router.state.location
  if (shown) {
    // The router restores its saved position when it starts. The visitor may be further along.
    const positions = JSON.parse(sessionStorage.getItem(scrollPositionsKey) ?? "{}")
    sessionStorage.setItem(scrollPositionsKey, JSON.stringify({ ...positions, [key]: scrollY }))
  } else {
    // Clear the server HTML before revealing the root, so it never flashes.
    root.replaceChildren()
    page.remove("app-loading", "server-shown")
  }

  // Rendering in one step replaces a visible server page without a blank frame.
  flushSync(() =>
    createRoot(root).render(
      <StrictMode>
        <ConvexAuthProvider client={convex} api={api.auth}>
          <PreloadedProvider value={preloaded}>
            <App />
          </PreloadedProvider>
        </ConvexAuthProvider>
      </StrictMode>,
    ),
  )
  if (!shown) return

  // The router first scrolls to the top. Undo that before it is painted.
  window.scrollTo(0, scrollY)
  // Later pages animate as usual.
  const unsubscribe = router.subscribe(({ location }) => {
    if (location.key === key) return
    unsubscribe()
    page.remove("server-shown")
  })
}

void routerReady().then(start)
