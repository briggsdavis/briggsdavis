import { useEffect, useRef, useState, type FormEvent } from "react"
import { primaryButton, quietButton } from "@/lib/button-class"
import { errorMessage } from "@/lib/error-message"
import { inputClass } from "@/lib/input-class"

type Details = { title: string; date: string }

// en-CA formats dates as YYYY-MM-DD, in the reader's time zone.
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date())

export default function MeetingForm({
  meeting,
  active,
  onSave,
  close,
}: {
  meeting?: Details
  /** Whether the form is showing. Typing starts in the title when it appears. */
  active: boolean
  /** The second argument says whether Enter in the title saved the form. */
  onSave: (details: Details, entered: boolean) => Promise<unknown>
  close: () => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const title = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!active) return
    // A field cannot take focus until its opening animation has begun.
    const timer = setTimeout(() => title.current?.focus(), 50)
    return () => clearTimeout(timer)
  }, [active])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const data = new FormData(event.currentTarget)
    const entered = document.activeElement === title.current
    setPending(true)
    setError("")

    try {
      await onSave({ title: String(data.get("title")), date: String(data.get("date")) }, entered)
      close()
    } catch (cause) {
      setError(errorMessage(cause, "Could not save the meeting. Try again."))
      setPending(false)
    }
  }

  return (
    <form onSubmit={save} aria-busy={pending} className="animate-admin-enter py-6">
      <fieldset disabled={pending} className="grid gap-5 disabled:opacity-60">
        <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
          <label className="grid gap-2 text-sm">
            Title
            <input
              ref={title}
              className={inputClass}
              name="title"
              defaultValue={meeting?.title}
              maxLength={160}
              required
            />
          </label>
          <label className="grid gap-2 text-sm">
            Date
            <input
              className={inputClass}
              name="date"
              type="date"
              defaultValue={meeting?.date ?? today()}
              required
            />
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className={primaryButton}>
            {pending ? "Saving…" : meeting ? "Save changes" : "Create meeting"}
          </button>
          <button type="button" onClick={close} className={quietButton}>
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
