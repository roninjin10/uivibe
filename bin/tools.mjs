import { fileURLToPath } from "node:url"

// These pinned tools ship Node entry points. Run them directly, without a
// shell, an npm .cmd shim, or a second lookup of node on the caller's PATH.
const entries = new Map([
  ["vibe", "vibelang/bin/vibelang"],
  ["tsc", "typescript/bin/tsc"],
  ["vite", "vite/bin/vite.js"],
  ["vitest", "vitest/vitest.mjs"],
])

export function command(tool, args) {
  const entry = entries.get(tool)
  if (!entry) return [tool, args]
  const script = fileURLToPath(new URL("../node_modules/" + entry, import.meta.url))
  return [process.execPath, [script, ...args]]
}
