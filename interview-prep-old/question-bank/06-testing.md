# Testing — Question Bank

## 1. Philosophy

**Q: What do you test?**
Behaviour, not implementation. "Given this UI state, when the user does X, they
see Y." If a refactor that preserves behaviour breaks a test, it may be coupled
to implementation; check whether a meaningful contract changed before discarding it.

**Q: Testing trophy.**
Static (TS + ESLint) → unit (pure logic) → **integration/component (the bulk)** →
a thin layer of E2E on critical journeys. Integration gives the best
confidence-per-cost.

**Q: Is 100% coverage the goal?**
No. Coverage measures lines executed, not assertions made. Target meaningful
coverage on business logic and keep critical paths E2E-covered. Use coverage to
find untested areas, not as a KPI.

---

## 2. React Testing Library

**Q: Query priority.**
1. `getByRole` (+ `name`) — closest to how users and assistive tech find things
2. `getByLabelText` — form fields
3. `getByPlaceholderText`, `getByText`, `getByDisplayValue`
4. `getByTestId` — last resort

**Q: `getBy` vs `queryBy` vs `findBy`.**
`getBy` throws if absent (assert presence). `queryBy` returns `null` (assert
absence). `findBy` returns a promise with built-in `waitFor` (async appearance).

**Q: `userEvent` vs `fireEvent`.**
`userEvent` simulates a real interaction sequence (pointer down/up, focus, key
events, and respects `disabled`/`pointer-events`). `fireEvent` dispatches one
raw event. Prefer `userEvent`, and remember `userEvent.setup()` in v14.

**Q: Testing async UI.**

```jsx
const user = userEvent.setup();
render(<Search />);
await user.type(screen.getByRole('searchbox'), 'bond');
expect(await screen.findByRole('listbox')).toBeInTheDocument();
expect(screen.getAllByRole('option')).toHaveLength(3);
```

**Q: How do you test a custom hook?**

```jsx
const { result, rerender } = renderHook(({ v }) => useDebounce(v, 200), {
  initialProps: { v: 'a' },
});
rerender({ v: 'b' });
act(() => { jest.advanceTimersByTime(200); });
expect(result.current).toBe('b');
```

This example assumes Jest fake timers are enabled in setup. Flush pending timers
in cleanup where appropriate and restore real timers after each test; use `vi`
for Vitest. For promise-producing timers, use the runner's async timer helpers
and `await act(async () => ...)` as needed.

**Q: What is `act` for?**
It flushes React updates and effects so assertions see the settled UI. RTL wraps
most APIs in `act` already; you need it manually around timer advances and
direct store dispatches.

**Q: Testing a Redux-connected component.**
Render with a real store created per test (`setupStore(preloadedState)`) inside a
custom `renderWithProviders` helper. Don't mock `useSelector` — that tests the
mock, not the wiring.

---

## 3. Mocking

**Q: Why MSW over mocking `fetch`?**
MSW intercepts at the network layer, so the component runs its real fetching
code. Handlers are reusable across unit, integration, E2E and local dev. Mocking
`fetch` couples tests to implementation details.

```js
const server = setupServer(
  http.get('/v1/orders', () => HttpResponse.json([{ id: '1' }])),
);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

**Q: Snapshot tests — good or bad?**
Large DOM snapshots rot and get blindly re-approved. Use small, focused inline
snapshots for serialized data, and explicit assertions for UI.

**Q: Fake timers.**
`jest.useFakeTimers()` / `vi.useFakeTimers()` + `advanceTimersByTime`. With
`userEvent` v14 pass `{ advanceTimers: jest.advanceTimersByTime }` (or the `vi`
equivalent), await interactions, and restore timers to avoid cross-test leaks.

---

## 4. E2E

**Q: Playwright vs Cypress.**
Playwright: multi-browser (Chromium/Firefox/WebKit), true parallelism, multiple
tabs/origins, auto-waiting locators, trace viewer. Cypress: excellent DX and
time-travel debugging, but single-browser-tab model and its own async chaining.
Choose based on supported browser flows, team experience and CI needs; check
current versions rather than declaring a universal winner.

**Q: How do you stop flaky tests?**
Web-first assertions with auto-retry (`await expect(locator).toBeVisible()`),
never fixed sleeps, deterministic seeded test data, isolate state per test
(fresh storage state / API setup), mock third parties, run in the same
timezone/locale, and quarantine + fix rather than retry-forever.

**Q: What do you actually E2E test?**
Login, the primary money path (e.g. create → edit → submit an order), and any
flow where a regression is unrecoverable. Cover other risks at the cheapest
appropriate layer; layout and browser integration may still need browser tests.

---

## 5. Jest vs Vitest

| | Jest | Vitest |
|---|---|---|
| Transform | configurable (e.g. Babel, SWC, ts-jest) | Vite pipeline; details depend on version/plugins |
| Speed | benchmark the suite and worker setup | benchmark the suite and worker setup |
| ESM | support/mocking depend on version/config | ESM-oriented; mocking still has constraints |
| API | `jest` helpers | broadly compatible `vi` helpers, not identical |

The supplied workspace context shows Jest configurations in orderbook/deals and
Vitest configurations in allocation. That does **not** establish CRA usage, a
Vite application build, or a migration you performed. Distinguish test runner,
transformer and app bundler; confirm scripts/configurations before naming them.
Discuss a migration as your experience only if you actually contributed to it.

**Q: What tests matter for an editable, permissioned grid?**
Unit-test setters and mutation add/update/remove rules; component-test editing
with a fresh real store and network mocks, including unchanged values,
validation, save failures and rollback. Test out-of-order responses and
concurrent-edit conflicts so an older save cannot overwrite newer input.
Use real-browser tests for virtualization, focus, layout and keyboard navigation;
jsdom does not model actual layout. Test 401 reauthentication and 403 denial
without refresh loops. Hidden buttons are not proof of security: API integration
tests must verify unauthorized actions and forbidden fields are rejected/omitted.

---

## 6. Practice

1. Test autocomplete: debounce, loading, empty, error, keyboard navigation,
   abort on unmount and ignoring an older response after a newer query.
2. Test a value setter: original vs new value, mutation dispatched, no dispatch when unchanged.
3. Test an error boundary renders fallback and reports the error.
4. Add `jest-axe` to one component test and fix whatever it finds.
5. Write a Playwright create→edit→save spec. Browser request stubs make it a
  deterministic UI integration test; add a critical journey against a controlled
  test backend for genuine end-to-end coverage. Never use production writes.
