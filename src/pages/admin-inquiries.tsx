import { usePaginatedQuery } from "convex/react"
import { useState } from "react"
import { Segments } from "@/components/active-pill"
import Inquiry from "@/components/inquiry"
import { secondaryButton } from "@/lib/button-class"
import { api } from "../../convex/_generated/api"

const views = [
  { value: "inbox", label: "Inbox" },
  { value: "archived", label: "Archived" },
] as const

export default function AdminInquiries() {
  const [archived, setArchived] = useState(false)
  const { results, status, loadMore } = usePaginatedQuery(
    api.inquiries.list,
    { archived },
    { initialNumItems: 20 },
  )

  return (
    <section aria-labelledby="admin-heading">
      <title>Inquiries • Briggs Davis</title>
      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <h1 id="admin-heading" className="text-3xl font-semibold tracking-tight">
          Inquiries
        </h1>

        <Segments
          legend="Inquiry status"
          options={views}
          value={archived ? "archived" : "inbox"}
          onChange={(view) => setArchived(view === "archived")}
          className="flex gap-1 rounded-full bg-secondary p-1 text-sm"
          buttonClassName="min-h-9 px-5 font-medium"
        />
      </div>

      {status === "LoadingFirstPage" ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading inquiries…
        </output>
      ) : results.length === 0 ? (
        <output className="admin-card block text-sm text-muted-foreground">
          {archived ? "Nothing archived." : "All quiet. New inquiries will appear here."}
        </output>
      ) : (
        <ul className="admin-card animate-admin-enter divide-y divide-border/40 py-1">
          {results.map((inquiry) => (
            <li key={inquiry._id}>
              <Inquiry inquiry={inquiry} />
            </li>
          ))}
        </ul>
      )}

      {status === "CanLoadMore" || status === "LoadingMore" ? (
        <button
          type="button"
          onClick={() => loadMore(20)}
          disabled={status === "LoadingMore"}
          className={`${secondaryButton} mt-6`}
        >
          {status === "LoadingMore" ? "Loading…" : "Load more"}
        </button>
      ) : null}
    </section>
  )
}
