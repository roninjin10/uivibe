type JobStatus = "Queued" | "Running" | "Succeeded" | "Failed" | "Cancelled"
export function label(status: JobStatus) {
  switch (status) {
    case "Queued": return "Waiting"
    case "Running": return "Active"
    case "Succeeded": return "Released"
    case "Failed": return "Retry"
  }
}
