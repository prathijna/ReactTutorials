# React — Question Bank (with answers)

> Prepare for deeper questions, not a different employment history: state your
> actual 3 years of experience. Separate work you owned, work you observed, and
> approaches you would propose. React 18 is the baseline below; 19-only APIs
> are marked. Knowledge of a feature is not a claim of production experience.

## 1. Rendering & reconciliation

**Q: What happens when state updates?**
React queues an update and computes the next tree in the **render phase**.
Concurrent rendering can pause/restart/discard work, so render must be pure.
The **commit phase** synchronously applies needed DOM changes and runs layout
effects. Passive effects follow the commit but are not guaranteed to follow
paint. A render need not change the DOM, and abandoned renders do not run effects.

**Q: Diffing heuristics.**
Different element type → tear down subtree and rebuild. Same type → update props
in place. Lists → matched by `key`.

**Q: Why not use array index as key?**
On insert/remove/reorder, indices shift, so React matches the wrong elements.
Component state, focus and uncontrolled input values attach to the wrong row.
An index can be acceptable when item-to-position identity cannot change (for
example a fixed static list); stable data IDs are safer. Keys are unique among
siblings, not globally, and are not passed to the component as a normal prop.

**Q: What is Fiber?**
A linked-list-based reimplementation of the reconciler where each unit of work
is a fiber node. It lets React pause, resume, prioritise and abandon rendering
work — the foundation of concurrent features and time-slicing.

**Q: Batching in React 18?**
With a React 18 `createRoot`, automatic batching extends to updates in promises,
timers and native handlers. Legacy `ReactDOM.render` retains older behavior.
React does not merge separate intentional user events into one batch; do not
assume one batch spans arbitrary `await` boundaries. State is a snapshot for a
render: setters do not change the current handler's captured value. Use
`flushSync` sparingly for imperative integration requiring an immediate commit;
it can flush other pending work/effects too, and does not refresh that closure.

**Q: Why does StrictMode double-invoke in dev?**
It performs extra development-only checks, including extra calls to render/pure
initializer/updater functions and an extra effect setup → cleanup → setup cycle
on initial mounting under a root StrictMode boundary. This is a cleanup stress
test, not a literal full remount that necessarily discards state. Event handlers
are not double-called by this check. React 19 also documents extra callback-ref
checks; scope/version matters (React 19 subtree-only StrictMode does not add the
initial effect cycle). Production does not run these checks. Fix missing cleanup
and impure code rather than hiding duplicate setup with a ref flag; the check
alone does not prove a particular concurrent-production failure will occur.

---

## 2. Hooks

**Q: Rules of hooks — and why.**
Call at the top level, only from React functions. React stores hook state as an
ordered list per fiber and matches calls by call index, so conditional calls
desynchronise the list. More precisely: function components or custom hooks,
not event handlers or ordinary helpers. Custom hooks share logic, not state.
React 19's `use(resource)` is an exception that can be called conditionally/in
loops, but still only in components/hooks and not inside `try/catch`.

**Q: `useState` vs `useReducer`.**
`useReducer` when next state depends on previous in non-trivial ways, when
multiple values change together, when transitions form a state machine, or when
you want to pass a stable `dispatch` down instead of many callbacks.

**Q: `useEffect` vs `useLayoutEffect`.**
`useEffect` is the default for synchronization. Non-interaction effects generally
let the browser paint first, but interaction effects or layout-effect updates
can cause passive effects to run before paint. `useLayoutEffect` runs after DOM
mutation and before repaint; use it for measurement/positioning that must avoid
flicker. It blocks paint. Neither runs during server rendering; SSR cannot
provide layout information, and warning behavior depends on React/tooling.

**Follow-up: dependency/cleanup rules?** No array: after every commit of that
component. `[]`: no reactive dependencies, not a universal "exactly once" promise.
`[a, b]`: after the initial commit and when dependencies change by `Object.is`.
Cleanup runs before the next setup for changed dependencies and on unmount.
Include reactive values used by the effect; do not silence the lint rule to force
timing. The setup must return cleanup or nothing, not a promise: start an async
function inside it, handle errors, and cancel/ignore obsolete requests.

**Q: What is a stale closure?**
An effect/callback captured an old render's variables. Fixes: add the value to
the dependency array, use the functional updater `setX(prev => ...)`, or keep a
mutable ref updated outside render for values the callback must read fresh.
An updater fixes reads of that state, not stale props or other captured values.
Refs should not be used to conceal real synchronization dependencies.

**Q: When do `useMemo`/`useCallback` hurt?**
They add dependency checks, retained memory and complexity. Use them for measured
expensive calculations or identities needed by memoized children/hooks/context.
`useMemo` caches a result; `useCallback` caches a function identity, not its
execution result. They are performance optimizations, not correctness guarantees.
React Compiler can automate much memoization **when enabled in the build** and
when code is eligible; upgrading to React 19 alone does not enable it. Do not
remove manual memoization blindly from a non-compiled or unmeasured app.

**Q: `useRef` use cases.**
DOM access; storing mutable values that must not trigger re-render (timer ids,
previous committed values, latest-callback refs). Changing `.current` does not
schedule a render. Read/write it in effects or handlers, not to compute rendered
output (apart from predictable initialization). React attaches DOM refs at commit
and clears them on removal. Use state for information that determines the UI.

**Q: `useSyncExternalStore`?**
The subscription API for reading consistent external-store snapshots in
concurrent React. `getSnapshot` must return a cached/immutable value until the
store changes; `subscribe` should be stable to avoid needless resubscription.

```js
// Module scope; only called to subscribe on the client.
const subscribe = cb => {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
};
function useWindowWidth() {
  return useSyncExternalStore(
    subscribe,
    () => window.innerWidth,
    () => 1024, // same fallback on server and initial hydration
  );
}
```

**Q: `useTransition` vs `useDeferredValue`.**
`useTransition` marks non-urgent updates and exposes `isPending`; you control the
setter. `useDeferredValue` lets part of the UI lag behind a value, useful for a
prop too. Keep a controlled input's own state urgent. Neither is a fixed-delay
debounce, prevents network requests by itself, or moves CPU work to a worker.
The callback runs immediately; rendering updates can be interrupted. React 18
does not track async transition callbacks as Actions. React 19 supports async
Actions, but setters after `await` currently need another `startTransition` to
mark them as transitions. Handle stale/out-of-order async results separately.

**Q: Write `useDebounce`.**

```js
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
```

**Q: Track a previous committed value?**

```js
function useReportChange(value, report) {
  const previous = useRef(value);
  useEffect(() => {
    if (!Object.is(previous.current, value)) report(previous.current, value);
    previous.current = value;
  }, [value, report]);
}
```
Use refs for comparisons inside effects/handlers. The older `usePrevious`
pattern that returns `ref.current` during render conflicts with current ref
purity guidance; use a deliberately modeled state transition if the UI needs
both previous and current values.

**Q: "You might not need an effect" — when is `useEffect` wrong?**
Deriving state from props (compute during render instead); resetting an entire
subtree when its identity changes (consider a `key`); transforming data for
display (compute or `useMemo`);
handling user events (do it in the handler). Effects are for **synchronising
with external systems** — network, subscriptions, DOM APIs, timers.

---

## 3. Context & composition

**Q: Why does Context cause re-renders?**
Consumers reading that context update when the provider's `value` changes by
`Object.is`; `memo` does not block context updates.
`<Ctx.Provider value={{ user, setUser }}>` creates a new object every render.
Fixes: `useMemo` the value, split state and dispatch into two contexts, or use a
store with selectors (`useSyncExternalStore`, Zustand, Redux).

**Q: Context vs Redux.**
Context distributes values; state can be owned by `useState`/`useReducer` in its
provider. Context has no built-in selector subscriptions or Redux-style middleware
and time-travel tooling; it still participates in React batching. Choose based
on ownership, update frequency and tooling needs, not a blanket app-size rule.

**Q: Compound component pattern.**

```jsx
const TabsCtx = createContext(null);
function Tabs({ children, defaultValue }) {
  const [active, setActive] = useState(defaultValue);
  const value = useMemo(() => ({ active, setActive }), [active]);
  return <TabsCtx.Provider value={value}>{children}</TabsCtx.Provider>;
}
Tabs.List = ({ children }) => <div role="tablist">{children}</div>;
Tabs.Tab = ({ value, children }) => {
  const { active, setActive } = useContext(TabsCtx);
  return <button role="tab" aria-selected={active === value} onClick={() => setActive(value)}>{children}</button>;
};
Tabs.Panel = ({ value, children }) => {
  const { active } = useContext(TabsCtx);
  return active === value ? <div role="tabpanel">{children}</div> : null;
};
```
Composition sketch only: accessible tabs also require linked tab/panel IDs,
roving `tabIndex`, arrow/Home/End keyboard navigation and focus management.

**Q: Controlled vs uncontrolled.**
Controlled: React state is the source of truth (`value` + `onChange`) — enables
validation, formatting, conditional disabling. Uncontrolled: the DOM owns it
(`defaultValue` + `ref`) — less code, fewer renders, good for big forms
(react-hook-form is built on this).
Do not switch an input between controlled and uncontrolled; initialize a
controlled text input to `''`, not `undefined`. Use `checked` for checkboxes.
Uncontrolled inputs can still trigger renders through other subscribed state.

**Q: Error boundaries.**
Class components using `getDerivedStateFromError` for fallback UI and optionally
`componentDidCatch` for reporting (or a library wrapper). They catch descendant
render/lifecycle errors, not ordinary event-handler errors, arbitrary async
callback rejections, server rendering errors or their own errors. A rejected
`lazy` import surfaces during render and can reach a boundary. React 19 Actions
also integrate with error boundaries; do not generalize that to every promise.

---

## 4. Performance

**Q: How do you debug "why did this re-render"?**
React DevTools Profiler → record → inspect the commit flamegraph and "Why did
this render?" (enable *Record why each component rendered*). Check for new
object/array/function props, context value identity, and state updates that set
an equal-but-new value.

**Q: Optimization checklist.**
1. Colocate state as low as possible; lift only when shared.
2. Use composition to keep an expensive subtree outside the owner of hot state;
  stable children can bail out, but updates in their creator still matter.
3. `React.memo` on leaves of hot lists, with stable props.
4. Virtualize long lists (react-window, AG Grid row virtualization).
5. Memoize selectors (`createSelector`) and derived data.
6. Code-split routes and heavy components.
7. Debounce high-frequency inputs; `useDeferredValue` for expensive filters.
8. Keep bundle budgets; analyse with `webpack-bundle-analyzer` / `source-map-explorer`.

**Q: `React.memo` — when does it not work?**
Default comparison uses `Object.is` per prop. Fresh objects/functions/JSX can
defeat the bailout; the component's own state and consumed context still update.
A custom comparator must compare all relevant props, including functions, or
it can retain stale closures; measure its cost against rendering.

**Q: Grid-specific perf (your domain).**
Keep column definitions stable when unchanged (define outside render or
`useMemo`), use `getRowId` for row identity, prefer value getters/formatters over
unnecessary custom cell renderers, and avoid needless parameter churn. Compare
immutable `rowData` updates with transactions for the actual row model/workload;
`applyTransactionAsync` can batch high-frequency client-side transactions.
Do not claim transactions always beat replacing `rowData`; profile first.

---

## 5. Routing, SSR, forms

- **React Router**: nested routes and `Outlet`, route params vs query params, `useNavigate`, data-router `loader`/`action` APIs (v6.4+) and route-level code splitting. Client auth guards improve UX; the server must enforce authorization.
- **CSR / SSR / SSG / ISR**: browser rendering / per-request HTML / build-time HTML / framework-managed regeneration. Hydration attaches React to matching server HTML. Deterministic initial data avoids mismatches; `useId` solves matching IDs, not dates, random content or list keys.
- **RSC**: server components execute on the server/build system; their component code is not shipped for client execution, but output and client dependencies still are. They cannot use client state/effects. `'use client'` marks a module boundary, not "never rendered on the server". RSC and SSR are different concepts and require framework/bundler support.
- **Forms**: react-hook-form (uncontrolled + subscription-based re-render) vs Formik (controlled); schema validation with Zod resolver.

---

## 6. Rapid fire

- **Key of a component vs key to reset state** — changing `key` unmounts and remounts, discarding state. The cleanest "reset on prop change".
- **Portals** — render into a different DOM node while keeping React tree context/event bubbling.
- **Fragments** — `<>...</>`; keyed fragments need `<React.Fragment key=...>`.
- **Lazy initial state** — the initializer runs on initialization, not every render; keep it pure because StrictMode may call it twice in development and remounting initializes again.
- **Refs callback** — React 18 callbacks handle node attachment and `null` detachment. React 19 permits a returned cleanup, called instead of the `null` call for that attachment. Use block bodies to avoid accidentally returning an assignment. Function components accept `ref` as a prop in 19; use `forwardRef` in 18.
- **`useId`** — SSR-safe unique ids for label/input association.
- **`flushSync`** — force synchronous commit; use sparingly.
- **Suspense** — shows a fallback for supported suspending resources such as `lazy` or framework-integrated data. It does not detect ordinary fetches inside effects; errors need boundaries, not just loading fallbacks.

## 7. Commonly tested follow-ups

**Q: Props, state and one-way data flow?** Props are parent-supplied read-only
inputs; state is component-owned memory. Lift shared state to the nearest owner,
pass values down and callbacks up. Avoid copying props into state without a clear
reset/editing policy. Replace changed objects/arrays rather than mutating them.

**Q: Three `setCount(count + 1)` calls vs three `setCount(c => c + 1)` calls?**
In one handler the first queues the same replacement three times (+1). The
second queues three pure transformations applied in order (+3). Setters return
no promise; `await setCount(...)` is not a way to await a commit.

**Q: React 19 topics to recognize, not invent experience with?** `useActionState`,
`useOptimistic`, form Actions and `use` support pending/error/optimistic workflows;
learn them separately from the React 18 baseline. React Compiler is a separate
build integration. Explain actual project versions before describing adoption.
