import { Component } from "@effect/ui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Layer } from "effect"
import { DeployApi, Rollout } from "./core.vibe"
import { TuiConsole, TuiRoot } from "./TuiConsole.vibe"

// Observe command fibers separately from the reducer, which rejects stale reports.
function pendingConsole(started: number[], interrupted: number[]) {
  const pending = Layer.succeed(DeployApi, {
    deploy: (id: number) => Effect.sync(() => { started.push(id) }).pipe(
      Effect.flatMap(() => Effect.never),
      Effect.onInterrupt(() => Effect.sync(() => { interrupted.push(id) }))
    )
  })
  return TuiRoot.pipe(Component.provide(Rollout.layerFor(pending)))
}

function matchesHistory(frame: string, current: number, status: string, retired: number[]) {
  const rows = frame.split("\n")
  const hasStatus = (id: number, expected: string) =>
    rows.find(line => line.includes(`#${id}    `))?.includes(expected)
  return hasStatus(current, status) && retired.every(id => hasStatus(id, "Cancelled"))
}

const stale = "#1049    billing-worker    Running\n#1048    edge-router    Running"
if (matchesHistory(stale, 1049, "Running", [1048])) {
  throw new Error("Keys dd must reject a replaced deployment still shown as Running")
}

// Check every four-key schedule and each prefix. Settle at each key, with
// no simulated completions, so each new run must retire the previous one.
for (let mask = 0; mask < 16; mask++) {
  const keys = Array.from({ length: 4 }, (_, bit) => mask & (1 << bit) ? "d" : "c")
  const started: number[] = []
  const interrupted: number[] = []
  const issued: number[] = []
  const retired: number[] = []
  const exercise = Effect.gen(function* () {
    const app = yield* OpenTuiTest.mount(pendingConsole(started, interrupted), {}, { width: 80, height: 24 })
    let prefix = ""
    let live: number | undefined
    for (const key of keys) {
      prefix += key
      if (live !== undefined) retired.push(live)
      live = key === "d" ? 1048 + issued.length : undefined
      if (live !== undefined) issued.push(live)
      yield* app.pressKey(key)
      yield* app.settle
      const frame = yield* app.render
      const current = issued.at(-1) ?? 1048
      const status = live !== undefined ? "Running" : issued.length ? "Cancelled" : "Queued"
      if (started.join() !== issued.join() || interrupted.join() !== retired.join() ||
          !matchesHistory(frame, current, status, retired)) {
        throw new Error(`Keys ${prefix} expected ${current} ${status}, starts [${issued}] and stops [${retired}] shown as Cancelled. Got [${started}], [${interrupted}] and\n${frame}`)
      }
    }
  })
  await Effect.runPromise(Effect.scoped(exercise))
}

// Also exercise rapid replacement and cancellation without settling between keys.
const interruptions: number[] = []
const instrumented = pendingConsole([], interruptions)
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
