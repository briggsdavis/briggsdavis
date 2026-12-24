import { useConvexAuth } from "convex/react"
import { useEffect, useSyncExternalStore } from "react"
import { router } from "@/app/router"
import { startView } from "@/lib/visit"

// Automated checks run in Chrome but can pose as an iPhone. Browsers on a real one never have this.
const isPosing = /iPhone|iPod/.test(navigator.userAgent) && "userAgentData" in navigator

const getPath = () => router.state.location.pathname

/** Counts page views on the live site. Logged-in team members are left out. */
export default function VisitTracker() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const path = useSyncExternalStore(router.subscribe, getPath)
  const counted =
    import.meta.env.PROD && !isLoading && !isAuthenticated && !navigator.webdriver && !isPosing

  useEffect(() => (counted ? startView(path) : undefined), [counted, path])

  return null
}
