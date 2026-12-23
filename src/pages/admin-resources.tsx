import { useMutation, usePaginatedQuery } from "convex/react"
import { Check, Copy } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
import DeleteButton from "@/components/delete-button"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

function ResourceForm({ resource, close }: { resource?: Doc<"resources">; close: () => void }) {
  const create = useMutation(api.resources.create)
  const update = useMutation(api.resources.update)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    // FormData uses CRLF line breaks, which would end up in the copied prompt.
    const fields = {
      title: String(data.get("title")),
      content: String(data.get("content")).replaceAll("\r\n", "\n"),
    }
    setPending(true)
    setError("")

    try {
      if (resource) await update({ id: resource._id, ...fields })
      else await create(fields)
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the resource. Try again."))
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={pending} className="py-6">
      <fieldset disabled={pending} className="grid gap-5 disabled:opacity-60">
        <label className="grid gap-2 text-sm">
          Title
          <input
            className={inputClass}
            name="title"
            defaultValue={resource?.title}
            maxLength={120}
            required
          />
        </label>
        <label className="grid gap-2 text-sm">
          Content
          <textarea
            className={inputClass}
            name="content"
            defaultValue={resource?.content}
            rows={10}
            maxLength={50000}
            required
          />
        </label>
        <div className="flex items-center gap-6">
          <button
            type="submit"
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-black/80"
          >
            {pending ? "Saving…" : resource ? "Save changes" : "Create resource"}
          </button>
          <button type="button" onClick={close} className="min-h-11 text-sm">
            Cancel
          </button>
        </div>
      </fieldset>
      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-800">
          {error}
        </p>
      ) : null}
    </form>
  )
}

function CopyButton({ title, content }: { title: string; content: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")

  useEffect(() => {
    if (status === "idle") return
    const timer = setTimeout(() => setStatus("idle"), 2000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(content)
      setStatus("copied")
    } catch {
      setStatus("failed")
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-black/80"
    >
      {status === "copied" ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Copy aria-hidden="true" className="size-4" />
      )}
      <span aria-live="polite">
        {status === "copied" ? "Copied" : status === "failed" ? "Could not copy" : "Copy"}
      </span>
      <span className="sr-only">{title}</span>
    </button>
  )
}

function Resource({ resource }: { resource: Doc<"resources"> }) {
  const remove = useMutation(api.resources.remove)
  const [editing, setEditing] = useState(false)

  if (editing) return <ResourceForm resource={resource} close={() => setEditing(false)} />

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-xl font-medium tracking-tight wrap-anywhere sm:text-2xl">
          {resource.title}
        </h2>
        <p className="mt-1 line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
          {resource.content}
        </p>
      </div>
      <div className="flex items-center gap-5">
        <CopyButton title={resource.title} content={resource.content} />
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`Edit ${resource.title}`}
          className="min-h-11 text-sm"
        >
          Edit
        </button>
        <DeleteButton title={resource.title} onDelete={() => remove({ id: resource._id })} />
      </div>
    </div>
  )
}

export default function AdminResources() {
  const [creating, setCreating] = useState(false)
  const { results, status, loadMore } = usePaginatedQuery(
    api.resources.list,
    {},
    { initialNumItems: 20 },
  )

  return (
    <section>
      <title>Resources | Briggs Davis</title>

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-5xl font-semibold tracking-tight sm:text-6xl">Resources</h1>
        {creating ? null : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-black/80"
          >
            New resource
          </button>
        )}
      </div>

      {creating ? (
        <div className="border-t border-border/40">
          <ResourceForm close={() => setCreating(false)} />
        </div>
      ) : null}

      {status === "LoadingFirstPage" ? (
        <output className="block border-t border-border/40 py-10 text-sm text-muted-foreground">
          Loading resources…
        </output>
      ) : results.length === 0 ? (
        <p className="border-t border-border/40 py-12 text-muted-foreground">No resources yet.</p>
      ) : (
        <ul className="divide-y divide-border/40 border-y border-border/40">
          {results.map((resource) => (
            <li key={resource._id}>
              <Resource resource={resource} />
            </li>
          ))}
        </ul>
      )}

      {status === "CanLoadMore" || status === "LoadingMore" ? (
        <button
          type="button"
          onClick={() => loadMore(20)}
          disabled={status === "LoadingMore"}
          className="mt-8 rounded-full border border-border/40 px-6 py-3 text-sm transition-colors disabled:opacity-60"
        >
          {status === "LoadingMore" ? "Loading…" : "Load more"}
        </button>
      ) : null}
    </section>
  )
}
