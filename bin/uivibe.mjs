#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { command } from "./tools.mjs"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

process.chdir(fileURLToPath(new URL("../", import.meta.url)))
const run = (tool, ...args) => {
  const [executable, argv] = command(tool, args)
  if (executable !== tool && !existsSync(argv[0])) {
    console.error(`uivibe: ${tool} was not found. Run npm ci.`)
    process.exit(1)
  }
  const { error, status, signal } = spawnSync(executable, argv, { stdio: "inherit" })
  if (error) {
    const hint = tool === "bun" ? "Bun is required. Install Bun 1.4.5." : `${tool} was not found. Run npm ci.`
    console.error("uivibe: " + (error.code === "ENOENT" ? hint : error.message))
    process.exit(1)
  }
  if (signal) console.error(`uivibe: ${tool} was stopped by ${signal}`)
  if (status !== 0) process.exit(status ?? 1)
}
switch (process.argv[2]) {
  case "check":
    run("vibe", "--noEmit")
    run(process.execPath, "test/proofs.mjs")
    break
  case "tui":
  case "frame":
    run("vibe", "--noEmit", "false", "--rootDir", "src", "--outDir", ".tui")
    run("bun", process.argv[2] === "frame" ? ".tui/frame.js" : ".tui/terminal.js")
    break
  case "build":
    run("vite", "build")
    run(process.execPath, "--experimental-vm-modules", "bench/frontend.mjs")
    break
  case "test":
    run(process.execPath, "--test", "test/docs.test.js", "test/build.test.js")
    run("vitest", "run")
    break
  case "compare": run(process.execPath, "test/compare.mjs"); break
  case "prompt": process.stdout.write(readFileSync("SKILL.md")); break
  default:
    console.log("uivibe check | build | test | compare | tui | frame | prompt")
    if (process.argv[2] && process.argv[2] !== "help") process.exitCode = 2
}
