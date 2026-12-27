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

// Keep the live status and shortcuts visible as history reaches its 20-run cap.
const overflow = Effect.gen(function* () {
  const app = yield* OpenTuiTest.mount(instrumented, {}, { width: 80, height: 24 })
  let presses = 0
  for (const [count, newest, shown, older] of [[8, 1055, 13, 0], [9, 1056, 12, 2], [15, 1062, 12, 8]] as const) {
    while (presses < count) {
      yield* app.pressKey("d")
      presses++
    }
    yield* app.settle
    const frame = yield* app.render
    const rows = Array.from({ length: shown }, (_, offset) => `#${newest - offset}    `)
    const summary = older ? frame.includes(`${older} older deployments`) : !frame.includes("older deployments")
    if (!frame.includes(`#${newest}  /  `) || !frame.includes("[d] deploy") ||
        !rows.every(row => frame.includes(row)) || !summary) {
      throw new Error("History overflow at 80x24:\n" + frame)
    }
  }
  yield* app.pressKey("f")
  yield* app.settle
  const filtered = yield* app.render
  if (!filtered.includes("Filter: Failed") || !filtered.includes("#1045 ") || filtered.includes("older deployments")) {
    throw new Error("Failed filter must show the matching history:\n" + filtered)
  }

  // Run 1065 evicts the only seeded failure (#1045) from the 20-run history.
  for (let i = 0; i < 3; i++) yield* app.pressKey("d")
  yield* app.pressKey("f")
  yield* app.settle
  const empty = yield* app.render
  if (!empty.includes("Filter: Failed") || !empty.includes("No matching deployments") ||
      !empty.includes("[d] deploy web-client") || empty.includes("#1045 ")) {
    throw new Error("Missing empty history or next target after eviction:\n" + empty)
  }
  yield* app.pressKey("f")
  yield* app.settle
  const restored = yield* app.render
  if (!restored.includes("Filter: All") || !restored.includes("#1065    billing-worker") ||
      restored.includes("No matching deployments")) {
    throw new Error("All history did not return:\n" + restored)
  }
})
await Effect.runPromise(Effect.scoped(overflow))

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
