import { Trash2 } from "lucide-react"
import { useState } from "react"
import { trashButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"

export default function DeleteButton({
  title,
  onDelete,
}: {
  title: string
  onDelete: () => Promise<unknown>
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function remove() {
    if (pending || !window.confirm(`Delete “${title}”? This cannot be undone.`)) return

    setPending(true)
    setError("")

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
        onClick={remove}
        disabled={pending}
        aria-label={`Delete ${title}`}
        title="Delete"
        className={trashButton}
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </button>

      {error ? (
        <p role="alert" className="mt-2 max-w-xs text-xs text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  )
}
