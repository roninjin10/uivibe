import type { Html } from "@effect/ui/html"
import { cancel, type Job, type Msg } from "./shared"

export function List(h: Html.H<Msg>, jobs: Job[]) {
  return h.ul.class("jobs").children(
    jobs.length ? jobs.map(job =>
      h.li.key(job.id).children(
        h.strong.children(job.name),
        job.running &&
          h.button.on("click", cancel(job.id)).children("Cancel")
      )
    ) : h.li.children("No deployments")
  )
}
