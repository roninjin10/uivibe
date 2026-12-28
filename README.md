# UiVibe

[![CI](https://github.com/roninjin10/uivibe/actions/workflows/ci.yml/badge.svg)](https://github.com/roninjin10/uivibe/actions/workflows/ci.yml)

Run a rollout, replace it mid-flight, then watch both the command fiber and the log stream stop. The browser and native terminal use [one deployment model and update table](src/core.vibe). The simulated production lane needs no credentials and contacts no infrastructure.

![Chromium at 50% with five live deployment log entries](docs/evidence/console-live.png)

## Start a console

Use Node 26.15.1 and npm. Install Bun 1.4.5 for the native OpenTUI host.

```sh
npm ci
npm run dev
# In another terminal
npm run tui
```

Choose **Start deployment**, wait for a few ticks, then **Replace deployment** and **Cancel**. Filter by **Cancelled** to see both runs. After a cancellation, failure or success, **Start next deployment** creates a new run for the displayed target. The lane cycles through edge-router, billing-worker, web-client and events-api. Replacing a running deployment also advances to the next service. On narrow screens, tab into **Release history** and use the arrow keys to scroll across the table.

In the terminal **d** deploys the service shown beside the shortcut, **c** cancels the current run and **f** toggles between Failed and All. The heading shows the selected filter. If no failures remain, press **f** again to see all runs. Each process starts its own in-memory session. A ten-second rollout fails when its ID is divisible by five.

Use at least 80×24 cells in the terminal. When more than 13 deployments match the filter, the console shows the newest 12 and a count of older matches. The filter still searches all 20 retained deployments.

[Native OpenTUI frame](docs/evidence/tui-snapshot.txt) · [Language guide](docs/language.md) · [Agent starter](SKILL.md) · [Measured comparison](docs/evidence/comparison.md)

## Cancellation checks

Run `npm test` for the generated histories, including stale reports. Then run
`npm run frame` for the real OpenTUI scheduler. It checks all 16 four-key
deploy and cancel sequences after each key, comparing command starts,
interruptions and rendered status. An additional rapid deploy, deploy, cancel
sequence settles only at the end. A failure reports the offending key prefix.

With Lean 4.36.0, run `lean -DwarningAsError=true verify/Rollout.lean`.
The [command model](verify/Rollout.lean) assumes fresh, increasing IDs. It
proves that once replaced or cancelled, a run stays retired under every
future sequence. Inserting its completion anywhere in that sequence cannot
affect the final command state. The proof omits logs, timers and rendering.

## What survives JSX?

[TypeScript #14729](https://github.com/microsoft/TypeScript/issues/14729) concerns the type of a JSX expression. VIP-76 in VibeLang 0.0.16 lowers builder-bound markup before type checking. These two expressions give the checker the same typed click handler.

| TSRX in `.vibex` | TypeScript builder |
|---|---|
| `@(h){ <button on:click={Msg.Deploy()}>Deploy</button> }` | `h.button.on("click", Msg.Deploy()).children("Deploy")` |

[TSRX](test/fixtures/safety.vibex) and [builders](test/fixtures/builder.ts) reject the same five mistakes. The [React control](test/fixtures/react.tsx) gives functions precise generic return types and tests both JSX and direct calls.

| Mistake | TSRX | Builder | React / stock TS |
|---|---|---|---|
| Oops in a Deploy view | TS2345 | TS2345 | JSX assignment passes |
| Parent drops AuditService | TS2375 | TS2375 | JSX assignment passes |
| Child inside input | TS2339 | TS2339 | Types accept it |
| div where button required | TS2322 | TS2322 | JSX assignment passes |
| modal on div | TS2684 | TS2684 | TS2322 |
| Missing Cancelled arm | EK4701 | Inferred switch passes | Inferred switch passes |

React checks intrinsic props. A callback returning a message can satisfy a void callback, and React’s input types permit children even though rendering them is invalid. Those are separate from JSX result erasure. Vibe’s exhaustive [match](test/fixtures/match.vibex) is another independent check.

## Reproduce the evidence

```sh
npm run check
npm test
npm run compare
npm run build
npx playwright install --with-deps chromium
npm run smoke
npm run --silent frame
node bin/uivibe.mjs prompt
```

The CLI also accepts `check`, `test`, `build`, `compare`, `tui` and `frame`. The smoke test starts a loopback Vite preview of the production build and refreshes both screenshots. Set `CHROMIUM_PATH` to use an existing executable. The frame command drives the native test renderer and checks interruption before printing the live frame.

![Cancelled filter after replacing and stopping deployments](docs/evidence/console-filtered.png)

## Tested examples

<!-- smithers:examples -->
- Running `uivibe prompt` prints the agent guide from SKILL.md. [Test](test/docs.test.js#L9)
- Help lists the documented console commands. An unknown command returns exit code 2. [Test](test/docs.test.js#L13)
<!-- tests 075d85f13f5c3f2ef6fc79d5f909b12862372ac8f27a477cb7f2cf85c1f80024 -->
<!-- /smithers:examples -->

[Refresh these examples](https://github.com/smithersai/action/blob/40d0826e9f0fab38e189aa64ab8fa6a25af23303/docs/README.md) after changing the tests.
