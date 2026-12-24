import { useMutation, usePaginatedQuery } from "convex/react"
import { Check, Copy, Pencil, X } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
import DeleteButton from "@/components/delete-button"
import Modal, { ConfirmModal } from "@/components/modal"
import {
  iconButton,
  primaryButton,
  quietButton,
  secondaryButton,
  smallButton,
} from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"
import { api } from "../../convex/_generated/api"
import type { Doc } from "../../convex/_generated/dataModel"

type FormState = "clean" | "changed" | "saving"

function ResourceForm({
  resource,
  setState,
  leave,
  close,
}: {
  resource?: Doc<"resources">
  setState: (state: FormState) => void
  /** Closes it, unless there is unsaved text to ask about. */
  leave: () => void
  close: () => void
}) {
  const create = useMutation(api.resources.create)
  const update = useMutation(api.resources.update)
  const [title, setTitle] = useState(resource?.title ?? "")
  const [content, setContent] = useState(resource?.content ?? "")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const changed = title !== (resource?.title ?? "") || content !== (resource?.content ?? "")

  useEffect(
    () => setState(pending ? "saving" : changed ? "changed" : "clean"),
    [pending, changed, setState],
  )

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setError("")

    try {
      if (resource) await update({ id: resource._id, title, content })
      else await create({ title, content })
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the resource. Try again."))
      setPending(false)
    }
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="resource-modal-title" className="text-2xl font-semibold tracking-tight">
          {resource ? "Edit resource" : "New resource"}
        </h2>
        <button type="button" onClick={leave} aria-label="Close" className={iconButton}>
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <form onSubmit={save} aria-busy={pending}>
        <fieldset disabled={pending} className="grid gap-5 disabled:opacity-60">
          <label className="grid gap-2 text-sm">
            Title
            <input
              className={inputClass}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              data-autofocus
              maxLength={120}
              required
            />
          </label>
          <label className="grid gap-2 text-sm">
            Content
            <textarea
              className={`${inputClass} h-[45svh] min-h-40 resize-none`}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={50000}
              required
            />
          </label>
          <div className="flex items-center justify-end gap-3">
            <button type="button" onClick={leave} className={quietButton}>
              Cancel
            </button>
            <button type="submit" className={primaryButton}>
              {pending ? "Saving…" : resource ? "Save changes" : "Create resource"}
            </button>
          </div>
        </fieldset>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-red-800">
            {error}
          </p>
        ) : null}
      </form>
    </>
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
      className={`${smallButton} bg-brand text-white hover:bg-brand/90`}
    >
      {status === "copied" ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Copy aria-hidden="true" className="size-4" />
      )}
      <span aria-live="polite" className="max-sm:sr-only">
        {status === "copied" ? "Copied" : status === "failed" ? "Could not copy" : "Copy"}
      </span>
      <span className="sr-only">{title}</span>
    </button>
  )
}

function Resource({ resource, edit }: { resource: Doc<"resources">; edit: () => void }) {
  const remove = useMutation(api.resources.remove)

  return (
    <div className="admin-card flex items-center gap-1 rounded-full py-1 pr-2 pl-5">
      <h2 title={resource.title} className="mr-3 min-w-0 flex-1 truncate font-medium">
        {resource.title}
      </h2>
      <CopyButton title={resource.title} content={resource.content} />
      <button
        type="button"
        onClick={edit}
        aria-label={`Edit ${resource.title}`}
        className={`${smallButton} hover:bg-secondary`}
      >
        <Pencil aria-hidden="true" className="size-4 sm:hidden" />
        <span className="max-sm:hidden">Edit</span>
      </button>
      <DeleteButton title={resource.title} onDelete={() => remove({ id: resource._id })} />
    </div>
  )
}

export default function AdminResources() {
  const [editing, setEditing] = useState<Doc<"resources"> | "new">()
  const [formState, setFormState] = useState<FormState>("clean")
  const [leaving, setLeaving] = useState(false)
  const close = () => setEditing(undefined)

  function leave() {
    if (formState === "changed") setLeaving(true)
    else if (formState === "clean") close()
  }
  const { results, status, loadMore } = usePaginatedQuery(
    api.resources.list,
    {},
    { initialNumItems: 20 },
  )

  return (
    <section>
      <title>Resources | Briggs Davis</title>

      <div className="admin-card mb-6 flex min-h-21 flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Resources</h1>
        <button type="button" onClick={() => setEditing("new")} className={primaryButton}>
          New resource
        </button>
      </div>

      <Modal
        open={editing !== undefined}
        onClose={leave}
        labelledBy="resource-modal-title"
        className="max-w-2xl"
      >
        <ResourceForm
          resource={editing === "new" ? undefined : editing}
          setState={setFormState}
          leave={leave}
          close={close}
        />
      </Modal>

      <ConfirmModal
        open={leaving}
        id="discard"
        title="Discard your changes?"
        text="What you typed has not been saved."
        action="Discard"
        cancel="Keep editing"
        onConfirm={() => {
          setLeaving(false)
          close()
        }}
        onCancel={() => setLeaving(false)}
      />

      {status === "LoadingFirstPage" ? (
        <output className="admin-card block text-sm text-muted-foreground">
          Loading resources…
        </output>
      ) : results.length === 0 ? (
        <p className="admin-card text-muted-foreground">No resources yet.</p>
      ) : (
        <ul className="grid animate-admin-enter grid-cols-1 gap-2">
          {results.map((resource) => (
            <li key={resource._id}>
              <Resource resource={resource} edit={() => setEditing(resource)} />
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
