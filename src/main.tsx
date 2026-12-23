// oxlint-disable import/no-unassigned-import
import { ConvexAuthProvider } from "@convex-dev/auth/react"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./app.tsx"
import { convex } from "./convex"
import { PreloadedProvider, readPreloaded } from "./lib/public-query"
import "@fontsource-variable/dm-sans/wght.css"
import "lenis/dist/lenis.css"
// import "@fontsource-variable/workbench"
import "./index.css"

const root = document.getElementById("root")!
const preloaded = readPreloaded()

// Clear the server HTML before revealing the root, so it never flashes.
root.replaceChildren()
document.documentElement.classList.remove("app-loading")

createRoot(root).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      <PreloadedProvider value={preloaded}>
        <App />
      </PreloadedProvider>
    </ConvexAuthProvider>
  </StrictMode>,
)
