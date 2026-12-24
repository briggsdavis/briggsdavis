import { useAuthActions } from "@convex-dev/auth/react"
import { useConvexAuth } from "convex/react"
import { Menu, X } from "lucide-react"
import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router"
import { routes } from "@/app/routes"
import { PillMotion } from "@/components/active-pill"
import AdminBackdrop from "@/components/admin-backdrop"
import AdminSidebar, { StudioLogo } from "@/components/admin-sidebar"
import { iconButton } from "@/lib/button-class"

export default function AdminLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    document.getElementById("admin-content")?.focus({ preventScroll: true })
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [pathname, isAuthenticated])

  async function logout() {
    if (pending) return
    setPending(true)
    setError("")

    try {
      await signOut()
    } catch {
      setError("Could not log out. Try again.")
    } finally {
      setPending(false)
    }
  }

  if (isLoading) {
    return (
      <output className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        One moment…
      </output>
    )
  }
  if (!isAuthenticated) return <Navigate to={routes.login} replace />

  return (
    <PillMotion>
      <div className="admin isolate min-h-svh" data-no-page-transition>
        <meta name="robots" content="noindex, nofollow" />
        <AdminBackdrop />
        <a
          href="#admin-content"
          className="fixed top-4 left-4 z-50 -translate-y-24 rounded-full bg-brand px-5 py-3 text-sm text-white focus:translate-y-0"
        >
          Skip to content
        </a>

        <div className="flex flex-col gap-6 p-3 md:flex-row md:items-start md:px-8 md:py-4 lg:px-12">
          <header className="admin-card sticky top-3 z-40 flex items-center justify-between p-3 pl-4 md:hidden">
            <StudioLogo />
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="admin-sidebar"
              aria-label="Menu"
              className={iconButton}
            >
              {menuOpen ? (
                <X aria-hidden="true" className="size-5" />
              ) : (
                <Menu aria-hidden="true" className="size-5" />
              )}
            </button>
          </header>

          <AdminSidebar
            menuOpen={menuOpen}
            closeMenu={() => setMenuOpen(false)}
            logout={logout}
            loggingOut={pending}
          />

          <main
            id="admin-content"
            tabIndex={-1}
            className="w-full min-w-0 flex-1 outline-none md:ml-70"
          >
            {error ? (
              <p role="alert" className="mb-8 text-sm text-red-800">
                {error}
              </p>
            ) : null}
            {/* A new key per page restarts the entrance animation. */}
            <div key={pathname} className="animate-admin-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </PillMotion>
  )
}
