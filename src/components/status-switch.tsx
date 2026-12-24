import { Segments } from "@/components/active-pill"
import { statusLabels, type Status } from "@/lib/ongoing"

const options = (["active", "pipeline"] as const).map((value) => ({
  value,
  label: statusLabels[value],
}))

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
    <Segments
      legend={label}
      options={options}
      value={value}
      onChange={onChange}
      className="grid w-56 shrink-0 grid-cols-2 rounded-full bg-secondary p-1 text-sm"
      buttonClassName="min-h-9"
      activeClassName="font-medium"
      idleClassName="text-muted-foreground hover:text-foreground"
      pillClassName="bg-white shadow-sm"
    />
  )
}
