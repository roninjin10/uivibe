import { Effect } from "effect"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { TuiConsole } from "./TuiConsole.vibe"

const capture = Effect.gen(function* () {
  const app = yield* OpenTuiTest.mount(TuiConsole, {}, { width: 78, height: 19 })
  yield* app.pressKey("d")
  yield* Effect.sleep(1250)
  return yield* app.render
})
const frame = await Effect.runPromise(Effect.scoped(capture))
if (!frame.includes("Running") || !frame.includes("Resolved image digest")) throw new Error(frame)
console.log(frame.split("\n").map(line => line.trimEnd()).join("\n").trimEnd())
