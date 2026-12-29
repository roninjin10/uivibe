import { spawnSync } from "node:child_process"
import { command } from "../bin/tools.mjs"
import assert from "node:assert/strict"

export function check(tool, config, expected) {
  const result = spawnSync(...command(tool, ["--noEmit", "--pretty", "false", "-p", "test/fixtures/" + config]), { encoding: "utf8" })
  if (result.error) throw result.error
  assert.equal(result.signal, null, `${config} stopped by ${result.signal}`)
  assert.equal(typeof result.status, "number", `${config} missing exit status`)
  const log = result.stdout + result.stderr
  const diagnostics = [...log.matchAll(/^.*?([^/\\\s]+\.(?:tsx?|vibex))\((\d+),\d+\): error (\w+): (.*)$/gm)]
  if (expected.length) {
    assert.ok([1, 2].includes(result.status), `${config} unexpected compiler exit ${result.status}\n${log}`)
  } else {
    assert.equal(result.status, 0, log)
  }
  assert.equal((log.match(/error (?:TS|EK)\d+:/g) ?? []).length, expected.length, log)
  assert.equal(diagnostics.length, expected.length, log)
  for (const [file, line, code, reason] of expected) {
    assert.ok(diagnostics.some(([, f, n, c, message]) =>
      f === file && +n === line && c === code && reason.test(message)), log)
  }
  console.log(config, expected.length ? expected.map(e => e[2]).join(" ") : "accepted")
}
const shared = file => [
  [file, 10, "TS2345", /Oops.*Deploy/],
  [file, 13, "TS2375", /AuditService.*never/],
  [file, 14, "TS2339", /children.*VoidElement/],
  [file, 15, "TS2684", /HTMLDivElement.*HTMLDialogElement/],
  [file, 16, "TS2322", /"div".*"button"/]
]
if (import.meta.main) {
  check("vibe", "tsconfig.json", [...shared("safety.vibex"), ["match.vibex", 4, "EK4701", /"Cancelled" is left/]])
  check("tsc", "builder.json", shared("builder.ts"))
  check("tsc", "react.json", [])
  check("tsc", "react-negative.json", [["react-negative.tsx", 1, "TS2322", /modal/]])
}
