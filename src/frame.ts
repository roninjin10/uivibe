import { Component } from "@effect/ui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Layer } from "effect"
import { DeployApi, Rollout } from "./core.vibe"
import { TuiConsole, TuiRoot } from "./TuiConsole.vibe"

// Use the real command scheduler. A guarded reducer alone could hide a leaked fiber.
const interruptions: number[] = []
const pending = Layer.succeed(DeployApi, {
  deploy: (id: number) => Effect.never.pipe(
    Effect.onInterrupt(() => Effect.sync(() => { interruptions.push(id) }))
  )
})
const instrumented = TuiRoot.pipe(Component.provide(Rollout.layerFor(pending)))
const exercise = Effect.gen(function* () {
  const app = yield* OpenTuiTest.mount(instrumented, {})
  yield* app.pressKey("d")
  yield* app.pressKey("d")
  yield* app.pressKey("c")
  yield* app.settle
  if (interruptions.join() !== "1048,1049") {
    throw new Error("Expected switch and cancel to interrupt both fibers, got " + interruptions)
  }
})
await Effect.runPromise(Effect.scoped(exercise))

const capture = Effect.gen(function* () {
  const app = yield* OpenTuiTest.mount(TuiConsole, {}, { width: 78, height: 19 })
  yield* app.pressKey("d")
  for (let i = 0; i < 100; i++) {
    const frame = yield* app.render
    if (frame.includes("Running") && frame.includes("Resolved image digest")) return frame
    yield* Effect.sleep(25)
  }
  throw new Error("No progress tick on terminal")
})
const frame = await Effect.runPromise(Effect.scoped(capture))
console.log(frame.split("\n").map(line => line.trimEnd()).join("\n").trimEnd())
