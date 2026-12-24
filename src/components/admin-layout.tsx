import { useAuthActions } from "@convex-dev/auth/react"
import { useConvexAuth } from "convex/react"
import { ArrowUpRight, Menu, X } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, Navigate, Outlet, useLocation } from "react-router"
import { routes } from "@/app/routes"
import AdminSidebar from "@/components/admin-sidebar"
import { iconButton, quietButton } from "@/lib/button-class"

export default function AdminLayout() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const { signOut } = useAuthActions()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    document.getElementById("admin-content")?.focus({ preventScroll: true })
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
    <div className="admin min-h-svh bg-background" data-no-page-transition>
      <meta name="robots" content="noindex, nofollow" />
      <a
        href="#admin-content"
        className="fixed top-4 left-4 z-50 -translate-y-24 rounded-full bg-black px-5 py-3 text-sm text-white focus:translate-y-0"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-border/40 bg-background px-4 sm:px-6">
        <Link
          to={routes.admin}
          className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
          aria-label="Briggs Davis studio"
        >
          <img src="/brand/logo.png" alt="" className="size-8 object-contain" />
          <span className="text-lg font-semibold tracking-tight">Studio</span>
        </Link>

        <div className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            to={routes.home}
            className={`${quietButton} group text-muted-foreground hover:text-foreground`}
          >
            View site{" "}
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
          <button
            type="button"
            onClick={logout}
            disabled={pending}
            className={`${quietButton} font-medium`}
          >
            {pending ? "Logging out…" : "Log out"}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            aria-label="Menu"
            className={`${iconButton} -mr-2 md:hidden`}
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <Menu aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </header>

      <div className="md:flex">
        <AdminSidebar menuOpen={menuOpen} closeMenu={() => setMenuOpen(false)} />

        <main
          id="admin-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-8 outline-none sm:px-6 sm:py-10"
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
  )
}
