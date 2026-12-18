# 02 — Infinite scroll (60-minute core)

**First slice:** use a native Load more button to fetch cursor 0 and append a
page. Keep this button when adding automatic loading. The
[starter](Feed.starter.tsx) is intentionally unfinished.

## Core

- Fetch the first page, append with stable post IDs, advance only after success.
- Add an IntersectionObserver sentinel; load while visible and more data exists.
  Recheck after each successful page if the sentinel still needs to fill the view.
- Use a synchronous ref guard as well as UI loading state: two observer/button
  callbacks in one render must not start concurrent loads. Keep Retry independent
  of observer transitions; clearing an error alone does not retry a visible sentinel.
- Show initial loading text, incremental loading, empty, and error states. Retry
  explicitly loads the failed cursor, without gaps or duplicate appended items.
- At `nextCursor === null`, stop observing and show the end message. Keep a
  keyboard-accessible button, disabled when loading or finished.
- Disconnect observers, abort requests, and ignore obsolete completions on cleanup.
  StrictMode may start and cancel an extra development request; correctness means
  no duplicate committed page, not an absolute single transport invocation.

## Stretch

Skeletons, card memoization after measurement, rootMargin prefetch, virtualization,
scroll restoration, or bounded page retention. Discuss opaque cursor vs offset
pagination with changing data; this fixture's numeric cursor is just an offset.

## Acceptance checks / final notes

[fetchPosts](Feed.helpers.ts) returns 20-item pages, 137 items total, after 500 ms.
Pass `{ fail: true }` for a deterministic error and `{ fail: false }` on Retry
to test recovery. There is no random failure or shared hidden failure counter.
It supports already-aborted signals and removes abort listeners on settlement.

- [ ] Rapid observer/button callbacks cause at most one active page load.
- [ ] Retry the second page; first-page data remains and the second appends once.
- [ ] The final page has 17 items and a null cursor; cursor 137 returns an empty page.
- [ ] Invalid cursors reject; an empty first-page stub renders an empty state.
- [ ] Unmount/replay cancels the old lifecycle without blocking a new lifecycle.
- [ ] Loading/end states are announced without stealing focus; button-only use works.

Assign request ownership explicitly. An old `finally` must not clear the in-flight
guard belonging to a newer lifecycle/request; compare request IDs before clearing.