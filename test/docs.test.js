import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const bin = "bin/uivibe.mjs";
const cli = (...args) => execFileSync(process.execPath, [bin, ...args], { encoding: "utf8" });

test("Docs: Running `uivibe prompt` prints the agent guide from SKILL.md.", () => {
  assert.equal(cli("prompt"), readFileSync("SKILL.md", "utf8"));
});

test("Docs: Help lists the documented console commands. An unknown command returns exit code 2.", () => {
  const help = cli("help");
  for (const command of ["check", "test", "build", "compare", "tui", "frame", "prompt"]) {
    assert.ok(help.split(/\s+/).includes(command), command);
  }
  const bad = spawnSync(process.execPath, [bin, "unknown"], { encoding: "utf8" });
  assert.equal(bad.status, 2);
  assert.equal(bad.stdout, help);
});
