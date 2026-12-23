import { useMutation } from "convex/react"
import DeleteButton from "@/components/delete-button"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"

export default function DeleteProject({ id, title }: { id: Id<"projects">; title: string }) {
  const remove = useMutation(api.projects.remove)

  return <DeleteButton title={title} onDelete={() => remove({ id })} />
}
