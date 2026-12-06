# Deployment list comparison

Each checked view renders the same keyed list, conditional Cancel button and empty state. Counts cover the entire file, including imports and whitespace for tokens. The shared Job, Msg and cancel definitions are excluded equally. Formatting affects both measures.

| View | Nonblank LOC | o200k_base tokens |
|---|---:|---:|
| [List.vibex](../../test/bench/List.vibex) | 14 | 121 |
| [Builder.ts](../../test/bench/Builder.ts) | 13 | 109 |
| [React.tsx](../../test/bench/React.tsx) | 13 | 116 |

Run `npm run compare` to regenerate with gpt-tokenizer. Run `npm run check` to verify the [fixtures](../../test/fixtures).

| Case | TSRX | Effect UI builder | Stock React TSX |
|---|---|---|---|
| Oops instead of Deploy | TS2345 | TS2345 | JSX assignment accepted |
| AuditService escapes parent | TS2375 | TS2375 | JSX assignment accepted |
| Child of input | TS2339 | TS2339 | Accepted by types |
| div used as button | TS2322 | TS2322 | JSX assignment accepted |
| modal on div | TS2684 | TS2684 | TS2322 |
| Missing Cancelled | EK4701 | Inferred TS switch accepts | Inferred TS switch accepts |

The React fixture gives components precise ReactElement return types. A stock JSX expression still widens. React click callbacks also allow an ignored return value. Void children involve React declarations, and exhaustiveness is a language feature. An explicit return contract or never check can harden a TypeScript switch. The modal control shows that intrinsic prop checking still works.
