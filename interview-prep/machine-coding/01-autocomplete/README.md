# 01 — Autocomplete (60-minute core)

**First slice:** controlled input → fetch → plain matching list. Then add
debounce and lifecycle safety; do not start with virtualization or a generic library.
The [starter](Autocomplete.starter.tsx) is intentionally unfinished.

## Core

- Search after 300 ms without edits and at least two trimmed characters.
- Show loading, empty, and error states; Retry must make a new attempt for the
  current query, not assign the same string back into state.
- Invalidate pending work **on input change**, not only when the next debounced
  value arrives. Abort transport and guard response commits. Hide stale options
  immediately; only results belonging to the current normalized query can select.
- Click or Enter selects. ArrowDown from no selection chooses the first item;
  ArrowUp chooses the last; subsequent arrows wrap. Prevent arrow scrolling.
- Escape, Tab, focus leaving the widget, and outside pointer interactions close
  it and clear the active option. Tab must retain normal focus navigation.
- Label the input. Use independent instance IDs, combobox/listbox/option roles,
  and an active descendant only when that exact option is rendered in the open
  list. Preserve input focus during option clicks; don't select on blur.
- Clear debounce timers, abort requests, and remove document listeners on cleanup.

## Stretch

Per-instance query cache, substring highlighting, scrolling the active option
into view, IME refinements, bounded/expiring cache, or recent searches. Multi-select
and virtualization are separate practice rounds, not the 60-minute baseline.

## Deterministic fixture

[searchFruits](Autocomplete.helpers.tsx) trims and lowercases queries. `ap` takes
600 ms; other queries take 200 ms (in addition to UI debounce). `error` **always**
rejects, including retries. A retry is successful behavior if a new request occurs
and the error is shown again; change the input to recover. Use a test stub that
fails once then resolves to verify recovery without changing the fixture.
`zz` produces no matches. Already-aborted signals reject immediately. Abort
listeners are removed on success, failure, and cancellation.

## Acceptance checks / final notes

- [ ] One-character input makes no request; rapid typing makes one settled request.
- [ ] Start `ap`, then type `apple` while `ap` is in flight: the old response
      cannot render or select during the new 300 ms debounce window.
- [ ] Repeat with a mock transport that ignores abort; the identity guard wins.
- [ ] Edit `ap → apple → ap`, clear the field, or select during pending work;
      no obsolete completion restores a dropdown or selection.
- [ ] ArrowUp from -1 selects the last item, including after reopening.
- [ ] Enter on loading/error/empty/closed popup does not select stale data.
- [ ] Escape/Tab/blur clear `aria-activedescendant`; every present value names
      a rendered option. Two mounted instances have distinct input/option IDs.
- [ ] Retry starts another request. Error → new valid query recovers.
- [ ] Option clicks work before blur; outside clicks close; unmount and StrictMode
      replay leave no obsolete timer/listener/request able to commit.
- [ ] Keyboard-test and screen-reader-test in the target browser separately.

The [reference](Autocomplete.solution.tsx) includes cache and highlighting as
stretch examples. Its cache is instance-local, unbounded, and assumes static fruit
data. It is an interview reference, not a production-ready combobox. It uses a
single effect with a debounce timer so raw-input cleanup happens immediately.
Closing preserves current query/results; selecting shows a separate selected
value, which is cleared by the next edit. Retry has the same 300 ms debounce.