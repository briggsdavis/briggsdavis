import { statusLabels, type Status } from "@/lib/ongoing"

export default function StatusSwitch({
  value,
  label,
  onChange,
}: {
  value: Status
  label: string
  onChange: (status: Status) => void
}) {
  return (
    <fieldset className="relative grid w-56 shrink-0 grid-cols-2 rounded-full bg-secondary p-1 text-sm">
      <legend className="sr-only">{label}</legend>
      <span
        aria-hidden="true"
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${value === "pipeline" ? "translate-x-full" : ""}`}
      />
      {(["active", "pipeline"] as const).map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => {
            if (value !== status) onChange(status)
          }}
          className={`relative min-h-9 cursor-pointer rounded-full transition duration-200 focus-visible:outline-2 active:scale-95 ${value === status ? "font-medium" : "text-muted-foreground hover:text-foreground"}`}
        >
          {statusLabels[status]}
        </button>
      ))}
    </fieldset>
  )
}
