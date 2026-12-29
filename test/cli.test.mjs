// @vitest-environment node
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "vitest"
import { check } from "./proofs.mjs"

// Run a copy of the CLI beside a stub compiler, with no other tools on PATH.
function cli(command, compilerStatus) {
  const root = mkdtempSync(join(tmpdir(), "uivibe-"))
  try {
    mkdirSync(join(root, "bin"))
    mkdirSync(join(root, "test"))
    mkdirSync(join(root, "node_modules/vibelang/bin"), { recursive: true })
    for (const script of ["proofs", "compare"]) {
      writeFileSync(join(root, `test/${script}.mjs`), `console.log("${script}")\n`)
    }
    for (const file of ["bin/uivibe.mjs", "bin/tools.mjs"])
      copyFileSync(file, join(root, file))
    writeFileSync(join(root, "node_modules/vibelang/bin/vibelang"),
      `console.error("stub diagnostic")\nprocess.exit(${compilerStatus})\n`)
    return spawnSync(process.execPath, [join(root, "bin/uivibe.mjs"), command], {
      encoding: "utf8", env: { PATH: join(root, "bin") }
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test("a failing tool keeps its exit status and output", () => {
  const result = cli("check", 2)
  assert.equal(result.status, 2)
  assert.equal(result.stderr, "stub diagnostic\n")
  assert.equal(result.stdout, "")
})

test("check and compare run their scripts without node on PATH", () => {
  for (const [command, script] of [["check", "proofs"], ["compare", "compare"]]) {
    const result = cli(command, 0)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout, script + "\n")
  }
})

test("a compiler killed after its expected diagnostic fails the negative proof", () => {
  const root = mkdtempSync(join(tmpdir(), "uivibe-"))
  try {
    const tsc = join(root, "tsc")
    const diagnostic = "#!/bin/sh\necho 'react-negative.tsx(1,1): error TS2322: modal'\n"
    const prove = () => check(tsc, "react-negative.json", [["react-negative.tsx", 1, "TS2322", /modal/]])
    writeFileSync(tsc, diagnostic + "exit 2\n", { mode: 0o755 })
    prove()
    writeFileSync(tsc, diagnostic + "kill -TERM $$\n")
    assert.throws(prove, /react-negative\.json stopped by SIGTERM/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test("a missing Bun gets a short message", () => {
  const result = cli("tui", 0)
  assert.equal(result.status, 1)
  assert.equal(result.stderr, "stub diagnostic\nuivibe: Bun is required. Install Bun 1.4.5.\n")
})

test("the language guide names the pinned Effect and Node versions", () => {
  const guide = readFileSync("docs/language.md", "utf8")
  const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"))
  const node = /node-version: (\S+)/.exec(readFileSync(".github/workflows/ci.yml", "utf8"))[1]
  assert.ok(guide.includes(`Effect ${dependencies.effect} `))
  assert.ok(guide.includes(`Node ${node}.`))
})
