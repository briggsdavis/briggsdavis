import { ConvexError } from "convex/values"

export const errorMessage = (cause: unknown, fallback: string) =>
  cause instanceof ConvexError && typeof cause.data === "string" ? cause.data : fallback
