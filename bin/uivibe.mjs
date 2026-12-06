#!/usr/bin/env node
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

process.chdir(fileURLToPath(new URL("../", import.meta.url)))
process.env.PATH = process.cwd() + "/node_modules/.bin:" + process.env.PATH
const run = (tool, ...args) => execFileSync(tool, args, { stdio: "inherit" })
switch (process.argv[2]) {
  case "check":
    run("vibe", "--noEmit")
    run("node", "test/proofs.mjs")
    break
  case "tui":
  case "frame":
    run("vibe", "--noEmit", "false", "--rootDir", "src", "--outDir", ".tui")
    run("bun", process.argv[2] === "frame" ? ".tui/frame.js" : ".tui/terminal.js")
    break
  case "build": run("vite", "build"); break
  case "test": run("vitest", "run"); break
  case "compare": run("node", "test/compare.mjs"); break
  case "prompt": process.stdout.write(readFileSync("SKILL.md")); break
  default:
    console.log("uivibe check | build | test | compare | tui | frame | prompt")
    if (process.argv[2] && process.argv[2] !== "help") process.exitCode = 2
}
