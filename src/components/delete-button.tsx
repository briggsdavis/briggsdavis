import { Trash2 } from "lucide-react"
import { useId, useState } from "react"
import { ConfirmModal } from "@/components/modal"
import { trashButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"

export default function DeleteButton({
  title,
  onDelete,
}: {
  title: string
  onDelete: () => Promise<unknown>
}) {
  const id = useId()
  const [asking, setAsking] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function remove() {
    if (pending) return

    setAsking(false)
    setPending(true)
    setError("")
    // Deleting can take this button off the page, so the window closes first.
    await new Promise((done) => setTimeout(done, 200))

    try {
      await onDelete()
    } catch (cause) {
      setError(errorMessage(cause, `Could not delete “${title}”. Try again.`))
      setPending(false)
    }
  }

  return (
    <div className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        onClick={() => setAsking(true)}
        disabled={pending}
        aria-label={`Delete ${title}`}
        title="Delete"
        className={trashButton}
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </button>

      <ConfirmModal
        open={asking}
        id={id}
        title={`Delete “${title}”?`}
        text="This cannot be undone."
        icon={<Trash2 className="size-5" />}
        action="Delete"
        onConfirm={remove}
        onCancel={() => setAsking(false)}
      />

      {error ? (
        <p role="alert" className="mt-2 max-w-xs text-xs text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  )
}
