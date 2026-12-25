# 4-Week Prep Plan

Start with [FINAL-REVISION.md](FINAL-REVISION.md) and the [offline recall tool](practice/index.html). This plan assumes roughly 2 hours on weekdays and 3–4 hours on a weekend practice day. Four weeks is a schedule, not an outcome guarantee; extend it if fundamentals or timed builds are weak.

## Daily ritual (about 2 hours)

| Minutes | Activity |
|---|---|
| 15 | Closed-book recall: 5 questions, including previous misses |
| 20 | One fundamental plus an output prediction, checked by execution |
| 30 | One JS utility or DSA problem; alternate days rather than rushing both |
| 40 | React build/test/debug work; use a full 60–90 minute block on mock days |
| 15 | Project-story rehearsal and error-log review |

- [ ] 1 output-prediction question (`drills/output-prediction.md`)
- [ ] 1 JS utility OR 1 DSA problem (easy/medium), with edge cases
- [ ] 30–60 minutes of building/testing, not only reading
- [ ] Say one question-bank answer **out loud** without reading

## Week 1 — Foundations

| Day | Focus | Deliverable |
|---|---|---|
| Mon | JS: event loop, closures, `this` | Answer all of `01-javascript.md` §1–3 out loud |
| Tue | JS: promises, async patterns | Implement `Promise.all`, `promisify`, `retry` |
| Wed | JS: prototypes, memory, modules | Implement `deepClone`, `deepEqual` |
| Thu | TS: generics, utility types | Finish `02-typescript.md` exercises |
| Fri | TS: discriminated unions, typing React | Type a generic `<Table<T>>` component |
| Sat | Machine coding | `01-autocomplete` — 60 min timed |
| Sun | Machine coding + review | `04-toast-system` — 60 min timed |

## Week 2 — React

| Day | Focus | Deliverable |
|---|---|---|
| Mon | Reconciliation, Fiber, keys, batching | Explain render vs commit phase in 2 min |
| Tue | Hooks internals, deps, stale closures | Write `usePrevious`, `useDebounce`, `useOnClickOutside` |
| Wed | Context, `useSyncExternalStore`, refs | Build a mini external store + subscribe |
| Thu | Patterns: compound, headless, HOC | Build compound `<Tabs>` with context |
| Fri | Performance: memo, virtualization, Profiler | Profile a 5k-row list, fix a re-render |
| Sat | Machine coding | `02-infinite-scroll` — 60 min timed |
| Sun | Machine coding | `03-file-tree` — 60 min timed |

## Week 3 — Architecture, data, testing

| Day | Focus | Deliverable |
|---|---|---|
| Mon | Redux Toolkit: slices, thunks, entity adapter | Rebuild a slice from memory |
| Tue | RTK Query / React Query: cache, optimistic updates | Optimistic like-button with rollback |
| Wed | Selectors, normalization, perf | `createSelector` chain + memoization explanation |
| Thu | Testing: RTL query priority, userEvent, MSW | Test the autocomplete you built |
| Fri | E2E + CI: Playwright, flake control | One Playwright spec |
| Sat | System design ×2 | News feed, design system — whiteboard |
| Sun | System design ×2 | Micro-frontends, real-time dashboard |

## Week 4 — Polish and mocks

| Day | Focus | Deliverable |
|---|---|---|
| Mon–Wed | Two targeted coding problems/day + weak-spot review | Explain complexity and log every miss |
| Thu | Behavioral: write 6 STAR stories | `08-behavioral.md` filled in |
| Fri | Resume/project deep-dive rehearsal | 5-min architecture walkthrough |
| Sat | Full mock loop (JS + React + machine coding) | Record yourself |
| Sun | Review recording, fix top 3 gaps | Final notes sheet |

---

## Weak-spot tracker

Revisit misses after roughly 1, 3 and 7 days. Re-solve without looking first; remembering a solution is not the same as deriving it.

## Readiness gate (run before scheduling priority interviews)

- [ ] Answer 24 of 30 mixed foundational questions accurately in 60–90 seconds each, including follow-ups.
- [ ] Complete two different 60–90 minute React core builds without AI, with keyboard support and loading/error states.
- [ ] Implement debounce, array flattening and ordered Promise aggregation, then test edge cases.
- [ ] Solve an unseen easy problem in ~20 minutes and a relevant medium in ~35 minutes while explaining complexity.
- [ ] Diagnose one stale-response bug and one unnecessary-render issue; demonstrate tests or profiling evidence.
- [ ] Defend two genuine project contributions, one architecture decision and one failure honestly.
- [ ] Complete two scored mock rounds using the rubric in the final guide; rework any weak category.

These are self-assessment thresholds, not a hiring benchmark. Do not postpone all applications until perfect: use lower-priority interviews to learn, while reserving preparation time for target companies.

| Topic | Missed on | Fixed? | Notes |
|---|---|---|---|
|  |  |  |  |
|  |  |  |  |
|  |  |  |  |

## Machine-coding log

| # | Problem | Time taken | Finished? | What broke |
|---|---|---|---|---|
| 1 | Autocomplete |  |  |  |
| 2 | Infinite scroll |  |  |  |
| 3 | File tree |  |  |  |
| 4 | Toast system |  |  |  |
| 5 | useFetch |  |  |  |
