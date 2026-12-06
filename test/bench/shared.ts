export type Job = { id: string, name: string, running: boolean }
export type Msg = { _tag: "Cancel", id: string }
export const cancel = (id: string): Msg => ({ _tag: "Cancel", id })
