import { cancel, type Job, type Msg } from "./shared"

export function List({ jobs, send }: { jobs: Job[], send: (msg: Msg) => void }) {
  return <ul className="jobs">
    {jobs.length ? jobs.map(job =>
      <li key={job.id}>
        <strong>{job.name}</strong>
        {job.running &&
          <button onClick={() => send(cancel(job.id))}>Cancel</button>
        }
      </li>
    ) : <li>No deployments</li>}
  </ul>
}
