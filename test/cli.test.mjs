// @vitest-environment node
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "vitest"

// Run a copy of the CLI beside a stub compiler, with no other tools on PATH.
function cli(command, compilerStatus) {
  const root = mkdtempSync(join(tmpdir(), "uivibe-"))
  try {
    mkdirSync(join(root, "bin"))
    mkdirSync(join(root, "node_modules/.bin"), { recursive: true })
    copyFileSync("bin/uivibe.mjs", join(root, "bin/uivibe.mjs"))
    writeFileSync(join(root, "node_modules/.bin/vibe"),
      `#!/bin/sh\necho "stub diagnostic" >&2\nexit ${compilerStatus}\n`, { mode: 0o755 })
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
