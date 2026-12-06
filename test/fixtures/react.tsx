import type { ReactElement } from "react"
type Deploy = { _tag: "Deploy" }
type Oops = { _tag: "Oops" }
interface AuditService { readonly audit: unique symbol }
type NodeFor<M, R> = ReactElement<{ message: M, requires: R }>
declare function Wrong(): NodeFor<Oops, never>
declare function AuditPanel(): NodeFor<Deploy, AuditService>
export const wrong: NodeFor<Deploy, never> = <Wrong />
export const clean: NodeFor<Deploy, never> = <main><AuditPanel /></main>
export const badVoid = <input>Illegal</input>
export const tag: ReactElement<unknown, "button"> = <div />
// React accepts a value-returning callback in a void context.
export const handler = <button onClick={() => ({ _tag: "Oops" } as const)}>Deploy</button>

// Direct calls preserve the generic return types. An unused directive fails tsc.
// @ts-expect-error Oops cannot satisfy Deploy
export const directWrong: NodeFor<Deploy, never> = Wrong()
// @ts-expect-error AuditService cannot satisfy never
export const directAudit: NodeFor<Deploy, never> = AuditPanel()
