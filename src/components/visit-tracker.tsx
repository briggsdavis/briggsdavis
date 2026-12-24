import { useConvexAuth } from "convex/react"
import { useEffect, useSyncExternalStore } from "react"
import { router } from "@/app/router"
import { startView } from "@/lib/visit"

const getPath = () => router.state.location.pathname

/** Counts page views on the live site. Logged-in team members are left out. */
export default function VisitTracker() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const path = useSyncExternalStore(router.subscribe, getPath)
  const counted = import.meta.env.PROD && !isLoading && !isAuthenticated && !navigator.webdriver

  useEffect(() => (counted ? startView(path) : undefined), [counted, path])

  return null
}
