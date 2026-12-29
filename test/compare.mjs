import { encode } from "gpt-tokenizer/encoding/o200k_base"
import { readFileSync, writeFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { command } from "../bin/tools.mjs"
for (const [tool, config] of [["vibe", "tsconfig"], ["tsc", "stock"]]) {
  execFileSync(...command(tool, ["--noEmit", "-p", "test/bench/" + config + ".json"]), { stdio: "inherit" })
}
const countNonblankLines = source => source.split(/\r?\n/).filter(line => line.trim()).length
const formatRow = (file, lines, tokens) => "| [" + file + "](../../test/bench/" + file + ") | " + lines + " | " + tokens + " |"

import assert from "node:assert/strict"
assert.equal(countNonblankLines(""), 0)
assert.equal(countNonblankLines(" \n\t"), 0)
assert.equal(countNonblankLines("first\r\n \r\nsecond\r\n"), 2)
for (const file of ["List.vibex", "Builder.ts", "React.tsx"]) {
  assert.equal(formatRow(file, 7, 23), "| [" + file + "](../../test/bench/" + file + ") | 7 | 23 |")
}

const rows = ["List.vibex", "Builder.ts", "React.tsx"].map(file => {
  const source = readFileSync("test/bench/" + file, "utf8")
  return formatRow(file, countNonblankLines(source), encode(source).length)
})
const report = [
  "# Deployment list comparison", "",
  "Each checked view renders the same keyed list, conditional Cancel button and empty state. Counts cover the entire file, including imports and whitespace for tokens. The shared Job, Msg and cancel definitions are excluded equally. Formatting affects both measures.", "",
  "| View | Nonblank LOC | o200k_base tokens |", "|---|---:|---:|", ...rows, "",
  "Run `npm run compare` to regenerate with gpt-tokenizer. Run `npm run check` to verify the [fixtures](../../test/fixtures).", "",
  "| Case | TSRX | Effect UI builder | Stock React TSX |", "|---|---|---|---|",
  "| Oops instead of Deploy | TS2345 | TS2345 | JSX assignment accepted |",
  "| AuditService escapes parent | TS2375 | TS2375 | JSX assignment accepted |",
  "| Child of input | TS2339 | TS2339 | Accepted by types |",
  "| div used as button | TS2322 | TS2322 | JSX assignment accepted |",
  "| modal on div | TS2684 | TS2684 | TS2322 |",
  "| Missing Cancelled | EK4701 | Inferred TS switch accepts | Inferred TS switch accepts |", "",
  "The React fixture gives components precise ReactElement return types. A stock JSX expression still widens. React click callbacks also allow an ignored return value. Void children involve React declarations, and exhaustiveness is a language feature. An explicit return contract or never check can harden a TypeScript switch. The modal control shows that intrinsic prop checking still works.", ""
].join("\n")
writeFileSync("docs/evidence/comparison.md", report)
console.log(report)
