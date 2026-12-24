import { Check } from "lucide-react"
import type { Kind } from "../../convex/model/steps"

const options = [
  { value: "website", other: "system", label: "Website" },
  { value: "system", other: "website", label: "System" },
] as const

export default function KindPicker({
  value,
  onChange,
}: {
  value: Kind
  onChange: (kind: Kind) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm">Type (choose one or both)</legend>
      <div className="flex gap-2">
        {options.map((option) => {
          const checked = value === "both" || value === option.value

          return (
            <label
              key={option.value}
              className="flex min-h-11 cursor-pointer items-center rounded-full border border-border/60 px-5 text-sm font-medium transition duration-200 ease-out hover:border-foreground active:scale-95 has-checked:border-black has-checked:bg-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  // A project always has a type, so the last one stays on.
                  if (value !== option.value) onChange(checked ? option.other : "both")
                }}
                className="sr-only"
              />
              <Check
                aria-hidden="true"
                className={`h-4 transition-all duration-200 motion-reduce:transition-none ${checked ? "mr-2 w-4 opacity-100" : "w-0 opacity-0"}`}
              />
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
