const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })

export const formatMeetingDate = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`))

export function reorder<Item>(items: Item[], from: number, to: number) {
  const next = [...items]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
