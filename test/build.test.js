import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"

// Exercise the actual budget checker without compiling the demo or running its code.
function build(source, exit = 0) {
  const dir = mkdtempSync(join(tmpdir(), "uivibe-build-"))
  try {
    for (const path of ["bin", "bench", "dist", "node_modules/.bin"])
      mkdirSync(join(dir, path), { recursive: true })
    for (const file of ["bin/uivibe.mjs", "bench/frontend.mjs"])
      copyFileSync(file, join(dir, file))
    writeFileSync(join(dir, "node_modules/.bin/vite"),
      `#!/bin/sh\n[ "$1" = build ] || exit 9\nexit ${exit}\n`, { mode: 0o755 })
    writeFileSync(join(dir, "dist/index.js"), source)
    return spawnSync(process.execPath, ["bin/uivibe.mjs", "build"], {
      cwd: dir, encoding: "utf8", env: { PATH: join(dir, "bin") },
    })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test("CLI build reports parsed bytes without evaluating the application", () => {
  const source = 'throw new Error("must never execute")'
  const result = build(source)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).totals.rawBytes, Buffer.byteLength(source))
})

test("CLI build propagates a frontend budget overrun", () => {
  const result = build("//" + "x".repeat(300_000))
  assert.equal(result.status, 1)
  assert.match(result.stderr, /rawBytes exceeds the frontend budget/)
})

test("a failed Vite build never measures stale output", () => {
  const result = build("throw new Error()", 7)
  assert.equal(result.status, 7)
  assert.equal(result.stdout, "")
})
