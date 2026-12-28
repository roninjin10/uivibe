# A deployment from click to frame

The application uses VibeLang and vibelang-vite 0.0.16, Effect 4.2.1 and the Effect UI, UI Kit and OpenTUI preview builds at `22128c6`. Keep the URL overrides aligned. The lockfile also selects the native OpenTUI runtime. The browser build runs in Node 26.15.1. The terminal CLI compiles the same project to ignored `.tui/` output and executes the terminal entry with Bun.

## Follow the command

[core.vibe](../src/core.vibe) defines Deployment and Model as serializable schemas. JobStatus is a closed literal union. The schema data Change describes Start, Tick, Finish and Stop. The exhaustive transition function handles each payload, while action maps every status to a button label. The UI update record handles each tagged Msg for both hosts.

The newest job is always first. Deploy consumes the initial queued run or allocates a new ID. Rollout uses one switch-mode lane. Starting another command interrupts the previous fiber. Cancel issues Command.interrupt. The update guard checks ID and Running status so stale completion and progress messages cannot revive cancelled work. Filters affect the visible history only. A new deployment resets the filter to All.

DeployApi exposes a typed DeployUnavailable failure. The live simulator sleeps ten seconds and fails every fifth ID. Rollout.layerFor captures a supplied service layer once and converts the typed result to Finished. To exercise a fast backend, provide `Rollout.layerFor(mock)` to WebRoot or TuiRoot with Component.provide. Replace the simulator with your own Layer.effect implementation to connect a backend.

The VIP-21 `effect function* telemetry` producer sleeps before each yield. Subscription.make keys the stream by job ID. Removing the key ends that subscription. Progress stops at 90 percent until the command succeeds. The displayed times are simulated step offsets.

## Read the template

[WebConsole.vibex](../src/WebConsole.vibex) imports Html and uses `view: (h, model) => @{ ... }`. The first parameter binds the builder. `@(h){ ... }` binds explicitly in the [negative suite](../test/fixtures/safety.vibex).

- `on:click={Msg.Cancel()}` becomes `.on("click", Msg.Cancel())`.
- `@if` and `@else` select controls. `@switch` chooses copy for the release status. Use an exhaustive Vibe match for a compiler-enforced closed set of arms.
- `@for (const job of jobs; key String(job.id))` keeps row identity through filtering. `@empty` supplies a table row when there are no matches.
- The AuditPanel fixture places the child inside `@try` with an `@catch` fallback. The synchronous fallback leaves the child's service requirement in the resulting parent type. Handle typed asynchronous failures in the Effect layer.
- `modal` lowers to a tag-specific builder method. Arbitrary raw attributes do not all have that guarantee. Input has no children method. The exact-tag test reads the builder's optional type marker with a non-null assertion in a compile-only fixture.

## Check the boundary

The [proof runner](../test/proofs.mjs) compiles isolated projects and checks the exact diagnostic count, location, code and relevant text. A broken import cannot satisfy a negative test. AuditPanel has a declared return signature with a real Effect context service. The target is inferred from a service-free main builder. Both have the same DOM node and tag. Only the requirement changes. The React control uses a generic ReactElement and checks that direct calls still fail where JSX assignments pass.

Story records commands and interruptions. TestClock collects all nine ticks. HtmlScene exercises the accessible controls. [frame.ts](../src/frame.ts) installs a never-completing backend, sends d, d, c through the native host and checks both finalizers before scope closure. An 80×24 mount checks the history window and filter with up to 20 deployments. The final mount captures the first live tick. Playwright runs the browser bundle through tick, replacement, cancellation, filtering and failed health check, then verifies that cancelled jobs stayed cancelled.

## Upstream references

- [VIP-76 grammar and lowering](https://github.com/smithersai/vibelang/blob/vibe/docs/design/vips/0076-tsrx-typed-jsx.md)
- [Lean model of the typing rules](https://github.com/smithersai/vibelang/blob/vibe/docs/design/formal/Vip76TsrxSoundness.lean)
- [Effect UI setup](https://github.com/smithersai/vibelang/blob/vibe/docs/user/src/setup/effect-ui.md)
- [Uploads](https://github.com/smithersai/vibelang/tree/vibe/examples/effect-ui-uploads) and [dual-host Snake](https://github.com/smithersai/vibelang/tree/vibe/examples/effect-ui-snake)

## Tested examples

<!-- smithers:examples -->
- Running `uivibe prompt` prints the agent guide from SKILL.md. [Test](../test/docs.test.js#L9)
- Help lists the documented console commands. An unknown command returns exit code 2. [Test](../test/docs.test.js#L13)
<!-- tests 075d85f13f5c3f2ef6fc79d5f909b12862372ac8f27a477cb7f2cf85c1f80024 -->
<!-- /smithers:examples -->
