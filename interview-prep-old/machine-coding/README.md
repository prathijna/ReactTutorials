# Machine coding — 3 YOE React practice kit

These are **standalone exercises**, not full apps or production libraries. Use an
existing React 18+ TypeScript sandbox. No installs or project scaffolding are part
of the exercise. Every starter is intentionally incomplete; TODOs, disabled
controls, and explicit placeholder errors are expected. A typecheck is not proof
that a starter works. Only autocomplete includes a reference solution.

## Practice rules

1. Timebox **each core to 60 minutes**. Agree scope with the interviewer first.
2. In a mock attempt, use React and browser APIs; do not copy the reference.
3. Explain decisions and checkpoints without narrating every keystroke.
4. Start with primitives (state, events, lists, effects) and a **working first
   slice**. Advanced features are optional, not a prerequisite to starting.
5. Stop at the timer, demonstrate what works, and state known gaps honestly.

| Minutes | Goal |
|---|---|
| 0–5 | Clarify inputs, states, accessibility, and core scope |
| 5–15 | Smallest working UI/data slice |
| 15–40 | Core behavior end to end |
| 40–52 | Failures, boundaries, cleanup, keyboard checks |
| 52–60 | Run acceptance checks; explain trade-offs and remaining TODOs |

## Exercises and final notes

Each brief contains the core, optional stretch, pitfalls, and self-review checks.

| Exercise | First slice | 60-minute core | Optional next rep |
|---|---|---|---|
| [Autocomplete](01-autocomplete/README.md) | Input + matching list | Debounce, request safety, selection, keyboard, states | Cache, highlighting, richer combobox behavior |
| [Infinite scroll](02-infinite-scroll/README.md) | Button loads first page | Pagination, observer, retry, cleanup, button fallback | Virtualization, restoration |
| [File tree](03-file-tree/README.md) | Recursive list + expand button | Selection, immutable add/delete | Lazy loading, full ARIA tree keyboard model |
| [Toast system](04-toast-system/README.md) | Show/dismiss one toast | Context API, stack, timers, announcements | Queue, portal, accurate pause/resume |
| [useFetch](05-use-fetch-hook/README.md) | One request + states | URL/skip changes, retry button, abort, stale guard | Selection, cache, backoff, shared requests |

## Self-review rubric (practice guidance, not an employer scorecard)

Score each applicable area 0 = absent, 1 = partial/explained, 2 = demonstrated.
Do not penalize omitted stretch work when the agreed core is sound.

| Area | Evidence |
|---|---|
| Scope and communication | Clarified requirements, explained choices and gaps |
| Decomposition | Small components/helpers, clear state ownership |
| State design | Derived values derived; invalid transitions addressed |
| Correctness | Core happy path and boundaries demonstrated |
| Async hygiene | Failures, stale responses, cleanup tested where applicable |
| Accessibility | Labels, native controls, keyboard and focus behavior |
| Code quality | Readable names, stable keys, focused effects and dependencies |

Missing cleanup is a bug **when an effect acquires resources**; not every effect
needs cleanup. Abort saves work where supported; an identity/aliveness guard
still protects commits if a transport ignores cancellation. ARIA roles alone do
not implement keyboard interaction or prove screen-reader compatibility.

## Reference and validation boundaries

- Attempt [the autocomplete starter](01-autocomplete/Autocomplete.starter.tsx)
  before opening [the reference](01-autocomplete/Autocomplete.solution.tsx).
- [Autocomplete helpers](01-autocomplete/Autocomplete.helpers.tsx) and
  [feed helpers](02-infinite-scroll/Feed.helpers.ts) are deterministic fixtures,
  separate from unfinished components. Import only the chosen exercise.
- Compile the reference and its helpers independently; do not require all TODO
  exercises to be implemented to validate it. Runtime checks and keyboard/assistive
  technology checks are separate from TypeScript checks.
- No full app, package setup, or work-repository changes are needed here. Broader
  preparation guides and tool setup live outside the scope of this folder.

### Verification performed (2026-09-28)

[validate.cjs](validate.cjs) is an optional standalone check, not app scaffolding.
Run it with Node and one or more existing dependency-root directories as positional
arguments. It resolves TypeScript, React, React DOM testing utilities, jsdom, and
fake timers from those directories without writing to them or installing packages.

- Strict no-emit TypeScript 5.8.2 checks passed for the isolated reference (no
  starter imports) and for all exercise TypeScript, with unused checks enabled.
- React 18.2.0/jsdom fake-clock checks cover fixture cancellation/listener cleanup,
  debounce, stale-response rejection with an abort-ignoring mock, real retry,
  ArrowUp from -1, Tab/Escape/blur, active-descendant targets, independent IDs,
  selection, outside close, StrictMode cleanup, and feed fixture behavior.
- Starters remain unimplemented. Their typecheck is not a behavior test. No full
  application build, visual browser check, screen-reader validation, or exhaustive
  production-readiness claim is implied by these checks.
