import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from "react"
import { createPortal } from "react-dom"
import { dangerButton, secondaryButton } from "@/lib/button-class"

type ModalProps = {
  /** Asked for with Escape or a click outside. */
  onClose: () => void
  /** The id of the heading that names it. */
  labelledBy: string
  describedBy?: string
  role?: "alertdialog"
  className?: string
  children: ReactNode
}

const leave = { duration: 0.18, ease: "easeIn" } as const
const stop = (event: SyntheticEvent) => event.stopPropagation()

function Dialog({ onClose, labelledBy, describedBy, role, className, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedOutside = useRef(false)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    // The page loses its scrollbar meanwhile and would shift by its width.
    if (!document.querySelector("dialog[open]")) {
      const root = document.documentElement
      root.style.setProperty("--scrollbar-gap", `${window.innerWidth - root.clientWidth}px`)
    }
    dialog.showModal()
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus()
    // Closing gives the focus back to the button that opened it.
    return () => dialog.close()
  }, [])

  return (
    <m.dialog
      ref={ref}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={(event) => {
        // Browsers can force it shut on a second Escape, before the animation or a question.
        const dialog = event.currentTarget
        if (dialog.open || !dialog.isConnected) return
        dialog.showModal()
        onClose()
      }}
      // React passes these on to the row that opened it, which would start a drag.
      onPointerDown={stop}
      onClick={stop}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return
        event.preventDefault()
        if (!event.repeat) onClose()
      }}
      className="admin fixed inset-0 m-0 size-full max-h-none max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-foreground outline-none backdrop:bg-transparent"
    >
      <m.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.25 } }}
        exit={{ opacity: 0, transition: leave }}
        className="fixed inset-0 bg-slate-900/35"
      />
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- Escape does the same. */}
      <div
        onPointerDown={(event) => {
          pressedOutside.current = event.target === event.currentTarget
        }}
        onClick={(event) => {
          if (pressedOutside.current && event.target === event.currentTarget) onClose()
        }}
        className="relative grid min-h-full place-items-center p-4"
      >
        <m.div
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96, transition: leave }}
          className={`admin-card w-full shadow-2xl shadow-slate-900/20 ${className ?? ""}`}
        >
          {children}
        </m.div>
      </div>
    </m.dialog>
  )
}

/** A window over the page that animates in and out. Needs PillMotion somewhere above it. */
export default function Modal({ open, ...props }: ModalProps & { open: boolean }) {
  return createPortal(
    <AnimatePresence>{open ? <Dialog key="dialog" {...props} /> : null}</AnimatePresence>,
    document.body,
  )
}

/** Asks before something that cannot be taken back. */
export function ConfirmModal({
  open,
  id,
  title,
  text,
  icon,
  action,
  cancel = "Cancel",
  onConfirm,
  onCancel,
}: {
  open: boolean
  id: string
  title: string
  text: string
  icon?: ReactNode
  action: string
  cancel?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      role="alertdialog"
      labelledBy={`${id}-title`}
      describedBy={`${id}-text`}
      className="max-w-sm"
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="mb-4 flex size-11 items-center justify-center rounded-full bg-red-100 text-red-700"
        >
          {icon}
        </span>
      ) : null}
      <h2 id={`${id}-title`} className="text-xl font-medium tracking-tight wrap-anywhere">
        {title}
      </h2>
      <p id={`${id}-text`} className="mt-1.5 text-sm text-muted-foreground">
        {text}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" data-autofocus onClick={onCancel} className={secondaryButton}>
          {cancel}
        </button>
        <button type="button" onClick={onConfirm} className={dangerButton}>
          {action}
        </button>
      </div>
    </Modal>
  )
}
