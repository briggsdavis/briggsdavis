import { usePaginatedQuery, useQuery } from "convex/react"
import {
  getFunctionName,
  type FunctionArgs,
  type FunctionReference,
  type FunctionReturnType,
} from "convex/server"
import { createContext, useContext } from "react"
import { api } from "../../convex/_generated/api"

/** Query results the server rendered with, keyed by query and arguments. */
export type Preloaded = Record<string, unknown>

export const preloadedElementId = "preloaded-data"
export const projectsPageSize = 50

const PreloadedContext = createContext<Preloaded>({})
export const PreloadedProvider = PreloadedContext.Provider

export const preloadKey = (query: FunctionReference<"query">, args: Record<string, unknown>) =>
  `${getFunctionName(query)}:${JSON.stringify(args)}`

export function readPreloaded(): Preloaded {
  const text = document.getElementById(preloadedElementId)?.textContent
  return text ? JSON.parse(text) : {}
}

/**
 * useQuery that starts from the server's result. Convex loads over a WebSocket, which Google's
 * renderer does not support, so without this it would index the loading state.
 */
export function usePublicQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query> | "skip",
): FunctionReturnType<Query> | undefined {
  const preloaded = useContext(PreloadedContext)
  const live = useQuery(query, args)

  if (live !== undefined || args === "skip") return live
  return preloaded[preloadKey(query, args)] as FunctionReturnType<Query> | undefined
}

export function usePublicProjects() {
  const preloaded = useContext(PreloadedContext)
  const live = usePaginatedQuery(api.projects.all, {}, { initialNumItems: projectsPageSize })
  const page = preloaded[preloadKey(api.projects.all, {})] as typeof live.results | undefined

  return live.status === "LoadingFirstPage" && page
    ? { results: page, status: "Preloaded" as const, loadMore: live.loadMore }
    : live
}
