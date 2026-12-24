import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password"
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
  type SignInWithUsernamePasswordResult,
  type SignUpWithUsernamePasswordResult,
} from "@convex-dev/auth/methods/username-password/react"
import { useConvexAuth } from "convex/react"
import { ConvexError } from "convex/values"
import { Eye, EyeOff } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Link, Navigate } from "react-router"
import { routes } from "@/app/routes"
import { api } from "../../convex/_generated/api"

const inputClass =
  "w-full rounded-xl border border-border/60 bg-card/40 px-4 py-3.5 text-base outline-none transition-colors focus:border-foreground focus:bg-white"
const buttonClass =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-black px-6 text-sm font-medium text-white transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait disabled:opacity-50"

type AuthResult = SignInWithUsernamePasswordResult | SignUpWithUsernamePasswordResult
type AuthError = Extract<AuthResult, { status: "error" }>["userError"]

function errorMessage(error: AuthError) {
  switch (error.error) {
    case "USER_NOT_FOUND":
    case "INVALID_CREDENTIALS":
      return "Could not log in. Check your email and password."
    case "RATE_LIMITED":
      return `Too many attempts. Try again in ${Math.ceil(error.retryAfterMs / 1000)} seconds.`
    case "USERNAME_TAKEN":
      return "You already have an account. Log in instead."
    case "PASSWORD_TOO_SHORT":
      return `Your password must have at least ${error.minimumLength} characters.`
    case "PASSWORD_TOO_LONG":
      return `Your password must have at most ${error.maximumLength} characters.`
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Your password can't start or end with a space."
    case "PASSWORD_TOO_COMMON":
      return "This password is too common. Choose a different one."
    case "OTHER_ERROR":
      return error.cause instanceof ConvexError && typeof error.cause.data === "string"
        ? error.cause.data
        : "Something went wrong. Try again."
    default:
      return "Enter a valid email address."
  }
}

export default function AuthPage({ flow }: { flow: "signIn" | "signUp" }) {
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth)
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword({
    signUpWithUsernamePassword: api.users.signUp,
  })
  const { isLoading, isAuthenticated } = useConvexAuth()
  const pending = signingIn || signingUp
  const [error, setError] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const signup = flow === "signUp"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    const credentials = {
      username: String(data.get("email")).trim().toLowerCase(),
      password: String(data.get("password")),
    }
    setError("")

    const result = await (signup ? signUp(credentials) : signIn(credentials))
    if (result.status === "error") setError(errorMessage(result.userError))
  }

  if (!isLoading && isAuthenticated) return <Navigate to={routes.admin} replace />

  return (
    <section className="flex min-h-svh items-center justify-center px-6 pt-32 pb-16">
      <div className="w-full max-w-sm">
        {isLoading ? (
          <output className="block py-12 text-sm text-muted-foreground">One moment…</output>
        ) : (
          <>
            <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              {signup ? "Join the studio." : "Welcome back."}
            </h1>
            <p className="mt-5 text-muted-foreground">
              {signup ? "For approved team members." : "Your studio. Behind the scenes."}
            </p>

            <form onSubmit={submit} className="mt-10" aria-busy={pending}>
              <fieldset disabled={pending} className="grid gap-6 disabled:opacity-60">
                <label className="grid gap-2.5 text-sm font-medium" htmlFor="auth-email">
                  Email
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    className={inputClass}
                  />
                </label>

                <div className="grid gap-2.5">
                  <label htmlFor="auth-password" className="text-sm font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={signup ? "new-password" : "current-password"}
                      minLength={signup ? DEFAULT_MIN_PASSWORD_LENGTH : undefined}
                      aria-describedby={signup ? "password-hint" : undefined}
                      required
                      className={`${inputClass} pr-14`}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute inset-y-1 right-1 flex w-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {signup ? (
                    <p id="password-hint" className="text-xs text-muted-foreground">
                      At least {DEFAULT_MIN_PASSWORD_LENGTH} characters.
                    </p>
                  ) : null}
                </div>

                <button type="submit" className={`${buttonClass} mt-2`}>
                  {pending ? "One moment…" : signup ? "Create account" : "Log in"}
                </button>
              </fieldset>
            </form>

            <p className="mt-8 border-t border-border/40 pt-6 text-sm text-muted-foreground">
              {signup ? "Already have an account? " : "New to the team? "}
              <Link
                to={signup ? routes.login : routes.signup}
                className="font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {signup ? "Log in" : "Create account"}
              </Link>
            </p>
          </>
        )}
        {error ? (
          <p role="alert" className="mt-5 text-sm text-red-800">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  )
}
