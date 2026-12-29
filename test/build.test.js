import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"

// Exercise the actual budget checker without compiling the demo or running its code.
function build(source, exit = 0) {
  const dir = mkdtempSync(join(tmpdir(), "uivibe build & test "))
  try {
    for (const path of ["bin", "bench", "dist", "node_modules/vite/bin"])
      mkdirSync(join(dir, path), { recursive: true })
    for (const file of ["bin/uivibe.mjs", "bin/tools.mjs", "bench/frontend.mjs"])
      copyFileSync(file, join(dir, file))
    writeFileSync(join(dir, "node_modules/vite/bin/vite.js"),
      `if (process.argv[2] !== "build") process.exit(9)\nprocess.exit(${exit})\n`)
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

test("proofs accept Windows diagnostic paths and reject an abnormal exit after a diagnostic", () => {
  const dir = mkdtempSync(join(tmpdir(), "uivibe proof & test "))
  try {
    for (const path of ["bin", "test", "node_modules/typescript/bin"])
      mkdirSync(join(dir, path), { recursive: true })
    for (const file of ["bin/tools.mjs", "test/proofs.mjs"])
      copyFileSync(file, join(dir, file))
    writeFileSync(join(dir, "test/run.mjs"),
      'import { check } from "./proofs.mjs"\ncheck("tsc", "negative.json", [["negative.tsx", 1, "TS2322", /modal/]])\n')
    const prove = status => {
      const diagnostic = String.raw`C:\project files\fixtures\negative.tsx(1,1): error TS2322: modal`
      writeFileSync(join(dir, "node_modules/typescript/bin/tsc"),
        `console.log(${JSON.stringify(diagnostic)})\nprocess.exit(${status})\n`)
      return spawnSync(process.execPath, ["test/run.mjs"], {
        cwd: dir, encoding: "utf8", env: { PATH: join(dir, "bin") },
      })
    }
    const normal = prove(2)
    assert.equal(normal.status, 0, normal.stderr)
    const crashed = prove(139)
    assert.equal(crashed.status, 1)
    assert.match(crashed.stderr, /negative.json unexpected compiler exit 139/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
