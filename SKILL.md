---
name: uivibe
description: Extend a VibeLang 0.0.16 deployment console with VIP-76 typed JSX, Effect UI commands and subscriptions, and a native OpenTUI host. Use for dual-host views and compiler regression proofs.
---

# UiVibe

Start with `npm ci` on Node 26.15.1. Run `npm run check` before changes. Use Bun 1.4.5 for OpenTUI. Read [the language guide](docs/language.md) and inspect the installed package declarations before adding a builder.

1. Add a state variant or schema field in `src/core.vibe`. Update the exhaustive transitions and action labels. Keep IDs monotonic so late events cannot change a newer rollout.
2. Define the message in UiSchema.TaggedEnum and handle it in the shared update object. Keep network effects behind DeployApi. Use Rollout.layerFor(mock) for immediate success.
3. Add the web action inside the h-bound region of `src/WebConsole.vibex`. Bind on:click to the message. Add a shortcut or output to `src/TuiConsole.vibe`. Keep presentation local to each host.
4. Add Story assertions for command arguments and interrupts, TestClock coverage for producers and HtmlScene assertions by role. Drive the built page with `test/browser.mjs` and the native renderer with `src/frame.ts`.
5. Run the README verification commands. When changing a negative fixture, inspect the actual compiler diagnostic and update its file, line, code and reason in `test/proofs.mjs`. Keep direct-call controls and compare all three benchmark views after any benchmark change.

Run `node bin/uivibe.mjs prompt` to print this guide.

## Tested examples

<!-- smithers:examples -->
- Running `uivibe prompt` prints the agent guide from SKILL.md. [Test](test/docs.test.js#L9)
- Help lists the documented console commands. An unknown command returns exit code 2. [Test](test/docs.test.js#L13)
<!-- tests 075d85f13f5c3f2ef6fc79d5f909b12862372ac8f27a477cb7f2cf85c1f80024 -->
<!-- /smithers:examples -->
