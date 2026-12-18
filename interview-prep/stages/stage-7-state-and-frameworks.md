# Stage 7 — State management, framework libraries and framework trivia

**Goal:** explain how React (and its main alternatives) work, choose and justify the right
state tool for each kind of state, build mini versions of popular libraries to prove you
understand them, and answer framework trivia with reasons. **Passing this stage's
readiness gate (§9) means you start applying.**

Prerequisites: stages 1–6. Core reading: [notes 14 — vanilla to React](../notes/14-from-vanilla-to-react.md),
[notes 15 — architecture and state](../notes/15-architecture-patterns-and-state.md),
[notes 16 — SPA/MPA/rendering](../notes/16-spa-mpa-routing-and-rendering.md).
Question banks: [React](../question-bank/03-react.md), [state and data](../question-bank/04-state-and-data.md),
[TypeScript](../question-bank/02-typescript.md), [testing](../question-bank/06-testing.md).

## 1. What this round tests

| Signal | Evidence |
|---|---|
| Mental model | Render vs commit, what triggers renders, why hooks have rules |
| Practical judgment | Picks local/URL/server/global state correctly and explains why |
| Library depth | Knows how Redux, Zustand, TanStack Query work inside, not just their APIs |
| Debugging | Stale closures, effect loops, unnecessary renders, hydration mismatches |
| Modern React | Concurrent features, Suspense, React 19 Actions, Server Components, React Compiler |
| Breadth | Can compare React with Vue, Angular, Svelte, Solid in a sentence each |

## 2. Learning ladder

| Level | Topic | Read / do |
|---|---|---|
| 0 | Components, props, state, events, lists + keys, conditional rendering, controlled forms | [React docs "Learn"](https://react.dev/learn), [notes 14 §1–§3](../notes/14-from-vanilla-to-react.md#1-the-core-problem-every-ui-library-solves) |
| 1 | Hooks: `useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`, `useContext`, `useReducer`, custom hooks | [question-bank/03 §2](../question-bank/03-react.md#2-hooks) |
| 2 | Rendering model: render/commit, reconciliation, Fiber, batching, re-render triggers | [notes 14 §4–§9](../notes/14-from-vanilla-to-react.md#4-render-and-commit) |
| 3 | State management: categories, Context, Redux Toolkit, Zustand, TanStack Query, URL state, forms | [notes 15 §6–§8](../notes/15-architecture-patterns-and-state.md#6-state-categories-and-where-each-belongs), §4–§5 below |
| 4 | Library internals: build mini Zustand, mini Redux, mini React Query, memoized selectors, router, signals | §6 below |
| 5 | Concurrent React, Suspense, React 19, Server Components, Next.js, SSR/hydration | [notes 14 §11–§12](../notes/14-from-vanilla-to-react.md#11-concurrent-features), [notes 16 §6](../notes/16-spa-mpa-routing-and-rendering.md#6-rendering-strategies) |
| 6 | Ecosystem and other frameworks: routing, forms, styling, testing; Vue, Angular, Svelte, Solid | §7–§8 below |

## 3. Framework trivia (cover the answer, say it aloud, then check)

### Rendering

**T1. What happens after `setState` is called?**
<details><summary>Answer</summary>

React queues the update with a priority (lane) and schedules a render. During the render
phase it calls that component (and, by default, its descendants) to produce new elements
and reconciles them with the previous tree. In the commit phase it applies the minimal
DOM changes, then runs layout effects, the browser paints, and passive effects run.
Multiple updates in the same event/tick are batched into one render.
</details>

**T2. Is the virtual DOM "fast"?**
<details><summary>Answer</summary>

Not inherently — hand-written optimal DOM updates are faster. The virtual DOM makes
**declarative** UI practical with good-enough performance by diffing descriptions and
patching only what changed. Signal-based frameworks (Solid, Svelte 5, Angular signals)
skip diffing by tracking exactly which DOM nodes depend on which values.
</details>

**T3. Does a child re-render if its props didn't change?**
<details><summary>Answer</summary>

Yes, by default — when a parent renders, its children render too. `React.memo` skips a
child when its props are shallow-equal (`Object.is` per prop). The React Compiler can
apply this automatically.
</details>

**T4. Why does React need keys, and what goes wrong with index keys?**
<details><summary>Answer</summary>

Keys give list items stable identity so React can match old and new children. With index
keys, inserting/removing/reordering shifts identities: component state, input values and
focus stay with the *position*, not the item. Use stable IDs from the data.
</details>

**T5. Why must the render phase be pure, and why does StrictMode render twice?**
<details><summary>Answer</summary>

Concurrent rendering may start, pause, discard and restart renders, so side effects in
render could run multiple times or for UI that never commits. StrictMode (development only)
double-invokes renders, and mounts/unmounts/re-mounts effects, to surface impure code and
missing cleanups.
</details>

### Hooks and effects

**T6. Why can't hooks be called conditionally?**
<details><summary>Answer</summary>

React stores hook state by **call order** on the component's fiber. A conditional call
shifts the order, so state would be read from the wrong slot.
</details>

**T7. What is a stale closure? Give a fix.**
<details><summary>Answer</summary>

A callback created during one render keeps reading that render's values. Example: a
`setInterval` inside `useEffect(..., [])` that logs `count` always logs `0`. Fixes:
functional updates (`setCount(c => c + 1)`), correct dependencies, or a ref holding the
latest value (or `useEffectEvent` where available).
</details>

**T8. `useMemo` vs `useCallback` vs `memo` — when not to use them?**
<details><summary>Answer</summary>

`useMemo` caches a computed value, `useCallback` caches a function identity, `memo` skips
re-rendering a component with equal props. Don't use them for cheap computations or props
that aren't passed to memoized children/effect dependencies — they add comparison cost and
noise. Measure first; the React Compiler reduces the need for manual memoization.
</details>

**T9. Why does an object in a dependency array cause an infinite effect loop?**
<details><summary>Answer</summary>

A new object literal is created every render, so `Object.is` sees a change every time; if
the effect sets state, it re-renders, creating a new object again. Depend on primitive
fields, memoize the object, or move it inside the effect.
</details>

**T10. In what order do effect cleanups run?**
<details><summary>Answer</summary>

Before the effect re-runs (with the previous render's values) and on unmount. Child
effects run before parent effects; cleanups for a commit run before new effects.
</details>

**T11. `useEffect` vs `useLayoutEffect` vs `useInsertionEffect`?**
<details><summary>Answer</summary>

`useEffect` runs after paint (non-blocking). `useLayoutEffect` runs after DOM mutation but
before paint (for measuring and synchronously adjusting layout). `useInsertionEffect` runs
before layout effects and is meant for CSS-in-JS libraries to inject styles.
</details>

**T12. What problem does `useSyncExternalStore` solve?**
<details><summary>Answer</summary>

Subscribing to an external mutable store (Redux, Zustand, browser APIs) safely under
concurrent rendering. Without it, different components could read different versions of
the store during one render ("tearing"). It requires `getSnapshot` to return a cached,
stable value when nothing changed.
</details>

**T13. Do custom hooks share state between components?**
<details><summary>Answer</summary>

No. They share **logic**; each component calling the hook gets its own state. To share
state, lift it up, use context, or use an external store.
</details>

### Context and state

**T14. Why can Context cause performance problems, and how do you fix them?**
<details><summary>Answer</summary>

Every consumer re-renders when the provider's `value` changes (by reference). A new object
literal each render re-renders all consumers. Fixes: memoize the value, split contexts by
concern/update frequency, separate state and dispatch contexts, put frequently changing
state in a selector-based store.
</details>

**T15. Server state vs client state?**
<details><summary>Answer</summary>

Server state is a **cache of data owned by the server**: it can be stale, needs fetching,
deduping, refetching, invalidation and pagination — use TanStack Query/RTK Query/SWR/Apollo.
Client state is owned by the UI (open panels, form drafts, selections) — use local state,
context or a client store.
</details>

**T16. Why normalize state?**
<details><summary>Answer</summary>

Storing entities once by ID (`{ byId, allIds }`) avoids duplicated copies drifting apart,
makes updates O(1), and keeps unrelated references stable so memoized selectors and
components don't re-render. Redux Toolkit's `createEntityAdapter` and normalized GraphQL
caches do this.
</details>

**T17. Redux vs Zustand vs Context?**
<details><summary>Answer</summary>

Context is dependency injection, not a state manager: fine for rarely changing values.
Zustand is a tiny selector-based store with no provider — great default for shared client
state. Redux Toolkit adds structure, middleware, devtools/time travel and RTK Query — good
for large teams and complex flows. All of them should leave server data to a query library.
</details>

**T18. TanStack Query: `staleTime` vs `gcTime`?**
<details><summary>Answer</summary>

`staleTime`: how long fetched data is considered fresh (no background refetch on mount/focus).
Default 0. `gcTime` (formerly `cacheTime`): how long **unused** cached data stays in memory
after the last subscriber unmounts before being garbage-collected. Default 5 minutes.
</details>

### Concurrent React, React 19, server

**T19. What is concurrent rendering?**
<details><summary>Answer</summary>

React can prepare a new UI in the background, interrupt it for urgent updates, and
discard work — rendering is interruptible. It's opt-in per update via transitions,
`useDeferredValue` and Suspense. Commits are still synchronous.
</details>

**T20. `useTransition` vs `useDeferredValue`?**
<details><summary>Answer</summary>

`useTransition` marks a **state update you control** as non-urgent and gives `isPending`.
`useDeferredValue` defers a **value you receive** (e.g. a prop or the query text), rendering
first with the old value and catching up later.
</details>

**T21. What can suspend, and what pairs with Suspense?**
<details><summary>Answer</summary>

`React.lazy` components, `use(promise)`, and Suspense-enabled data sources (framework
loaders, TanStack Query's `useSuspenseQuery`). Suspense shows a fallback while waiting;
an **error boundary** handles rejections.
</details>

**T22. What are React 19 Actions, `useActionState` and `useOptimistic`?**
<details><summary>Answer</summary>

Actions are async functions used in transitions (including `<form action={fn}>`); React
tracks pending state and errors. `useActionState` returns `[state, action, isPending]` for a
form action. `useOptimistic` shows an optimistic value while the action runs and reverts
automatically when it settles.
</details>

**T23. What does the React Compiler do?**
<details><summary>Answer</summary>

A build-time compiler that automatically memoizes components and values (like inserting
`memo`/`useMemo`/`useCallback` where safe). It relies on code following the Rules of React;
it reduces manual memoization but doesn't fix algorithmic problems or huge DOM sizes.
</details>

**T24. SSR vs React Server Components?**
<details><summary>Answer</summary>

SSR renders (client) components to HTML on the server, then ships their JS and hydrates
them. Server Components run only on the server, can access data directly, and their code
is never shipped or hydrated; they render to a serialized payload that the client merges.
They're combined in frameworks like Next.js: RSC for data/static parts, client components
(`'use client'`) for interactivity, SSR for the first HTML.
</details>

**T25. What do `'use client'` and `'use server'` mean?**
<details><summary>Answer</summary>

`'use client'` marks a module as a client boundary — its components (and what they import)
go into the client bundle and can use state/effects. `'use server'` marks server functions
that the client can call (form actions/mutations), executed on the server via a network request.
</details>

**T26. Common hydration mismatch causes?**
<details><summary>Answer</summary>

Non-deterministic render output (`Date.now()`, `Math.random()`), reading `window`/
`localStorage` during render, locale/time zone differences, invalid HTML nesting
(`<div>` inside `<p>`), browser extensions modifying the DOM. Move browser-only logic to effects.
</details>

### Everything else

**T27. What do error boundaries catch?**
<details><summary>Answer</summary>

Errors during rendering, in lifecycle methods and constructors of their child tree. Not
errors in event handlers, async code (unless rethrown into render), the boundary itself, or
server rendering. They're still written as class components (or via a library like
`react-error-boundary`).
</details>

**T28. How do events bubble through portals?**
<details><summary>Answer</summary>

Through the **React** tree, not the DOM tree: a click inside a portal-rendered modal
bubbles to the React parent that rendered the portal, even though the DOM node lives
elsewhere.
</details>

**T29. Refs in React 19?**
<details><summary>Answer</summary>

Function components can receive `ref` as a normal prop (no `forwardRef` needed), and ref
callbacks may return a cleanup function. Refs hold mutable values that don't trigger renders.
</details>

**T30. Controlled vs uncontrolled inputs — when each?**
<details><summary>Answer</summary>

Controlled: React state is the source of truth (`value` + `onChange`) — instant validation,
derived UI, formatting. Uncontrolled: the DOM holds the value (`defaultValue`, refs,
`FormData`) — fewer re-renders, simpler large forms, works with form actions.
</details>

More: [question-bank/03-react.md](../question-bank/03-react.md),
[question-bank/04-state-and-data.md](../question-bank/04-state-and-data.md),
[drills/output-prediction.md](../drills/output-prediction.md) items 9–12, 19, 23–24.

## 4. State management in practice

Decide by state **category** first ([notes 15 §6 decision flow](../notes/15-architecture-patterns-and-state.md#6-state-categories-and-where-each-belongs)),
then pick a tool.

### Memoized selectors (how Reselect / RTK `createSelector` work)

Derived data must keep a **stable reference** when inputs haven't changed — otherwise
every subscriber re-renders (and `useSyncExternalStore` may loop).

```js
function createSelector(inputSelectors, compute) {
  let lastInputs = null;
  let lastResult;
  return state => {
    const inputs = inputSelectors.map(select => select(state));
    if (lastInputs && inputs.every((value, i) => Object.is(value, lastInputs[i]))) return lastResult;
    lastInputs = inputs;
    lastResult = compute(...inputs);
    return lastResult;
  };
}

const selectVisibleTodos = createSelector(
  [state => state.todos, state => state.filter],
  (todos, filter) => (filter === 'all' ? todos : todos.filter(t => t.done === (filter === 'done'))),
);
```

### Redux Toolkit with async logic and RTK Query

```ts
// Async thunk: pending/fulfilled/rejected actions generated for you
export const fetchProfile = createAsyncThunk('profile/fetch', async (id: string, { signal }) => {
  const res = await fetch(`/api/users/${id}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Profile;
});

const profileSlice = createSlice({
  name: 'profile',
  initialState: { data: null as Profile | null, status: 'idle' as 'idle' | 'loading' | 'failed' },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchProfile.pending, state => { state.status = 'loading'; })
      .addCase(fetchProfile.fulfilled, (state, action) => { state.status = 'idle'; state.data = action.payload; })
      .addCase(fetchProfile.rejected, state => { state.status = 'failed'; });
  },
});

// RTK Query: server state with tag-based invalidation
export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Todo'],
  endpoints: build => ({
    getTodos: build.query<Todo[], void>({ query: () => 'todos', providesTags: ['Todo'] }),
    addTodo: build.mutation<Todo, Partial<Todo>>({
      query: body => ({ url: 'todos', method: 'POST', body }),
      invalidatesTags: ['Todo'],             // refetches getTodos automatically
    }),
  }),
});
export const { useGetTodosQuery, useAddTodoMutation } = api;
```

### TanStack Query: optimistic update with rollback

```tsx
const queryClient = useQueryClient();

const toggleTodo = useMutation({
  mutationFn: (todo: Todo) => api.updateTodo(todo.id, { done: !todo.done }),
  onMutate: async todo => {
    await queryClient.cancelQueries({ queryKey: ['todos'] });          // don't let a refetch overwrite us
    const previous = queryClient.getQueryData<Todo[]>(['todos']);
    queryClient.setQueryData<Todo[]>(['todos'], old =>
      old?.map(t => (t.id === todo.id ? { ...t, done: !t.done } : t)),
    );
    return { previous };
  },
  onError: (_error, _todo, context) => {
    queryClient.setQueryData(['todos'], context?.previous);            // rollback
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['todos'] }), // re-sync with server
});
```

### URL as state

```tsx
function ProductFilters() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? 'all';
  return (
    <select
      value={category}
      onChange={e => setParams(prev => {
        const next = new URLSearchParams(prev);
        next.set('category', e.target.value);
        next.delete('page');                          // reset pagination when filters change
        return next;
      })}
    >
      …
    </select>
  );
}
```

Shareable, bookmarkable, survives refresh, Back/Forward work — use it for filters, sort,
tabs, pagination, selected item.

### Forms

React Hook Form (uncontrolled inputs, minimal re-renders) + a schema validator (Zod) is
the common production pairing. React 19 form actions with `useActionState` cover simpler
forms, especially with server functions.

## 5. Choosing tools — a quick reference

| Need | Default choice | Alternatives |
|---|---|---|
| Local component state | `useState` / `useReducer` | — |
| Rarely changing global values (theme, locale, auth user) | Context | Zustand |
| Shared client state that changes often | Zustand | Redux Toolkit, Jotai |
| Complex workflows, middleware, large teams | Redux Toolkit | XState for explicit state machines |
| Server data | TanStack Query | RTK Query (if already on Redux), SWR, Apollo/urql (GraphQL) |
| Filters, pagination, tabs | URL search params | — |
| Forms | React Hook Form + Zod | Native forms + actions |
| Multi-step flows with strict transitions | `useReducer` with a state machine | XState |

## 6. Build mini versions of the libraries

Interviewers love "how would you build X?" because it proves you understand the tool.

### Mini Zustand

```js
import { useSyncExternalStore } from 'react';

export function create(initializer) {
  let state;
  const listeners = new Set();
  const getState = () => state;
  const setState = partial => {
    const patch = typeof partial === 'function' ? partial(state) : partial;
    if (Object.is(patch, state)) return;
    state = { ...state, ...patch };
    listeners.forEach(listener => listener());
  };
  const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  state = initializer(setState, getState);

  function useStore(selector = s => s) {
    return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
  }
  return Object.assign(useStore, { getState, setState, subscribe });
}

const useCart = create(set => ({
  items: [],
  add: item => set(s => ({ items: [...s.items, item] })),
}));
const count = useCart(s => s.items.length);       // re-renders only when the count changes
```

### Mini React Query

```js
import { useEffect, useSyncExternalStore } from 'react';

const cache = new Map();                            // key hash → entry

function getEntry(hash) {
  if (!cache.has(hash)) {
    const listeners = new Set();
    const entry = {
      state: { status: 'pending', data: undefined, error: null, updatedAt: 0 },
      promise: null,
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      set(patch) {
        entry.state = { ...entry.state, ...patch };   // new snapshot object → subscribers notice
        listeners.forEach(listener => listener());
      },
      fetch(fetcher) {
        entry.promise ??= fetcher()
          .then(data => entry.set({ status: 'success', data, error: null, updatedAt: Date.now() }))
          .catch(error => entry.set({ status: 'error', error }))
          .finally(() => { entry.promise = null; });
        return entry.promise;                       // concurrent callers share one request
      },
    };
    cache.set(hash, entry);
  }
  return cache.get(hash);
}

export function useQuery(key, fetcher, { staleTime = 0 } = {}) {
  const hash = JSON.stringify(key);
  const entry = getEntry(hash);
  const state = useSyncExternalStore(entry.subscribe, () => entry.state);

  useEffect(() => {
    if (Date.now() - entry.state.updatedAt > staleTime) entry.fetch(fetcher);
  }, [hash]);                                       // fetcher identity deliberately ignored

  return { ...state, refetch: () => entry.fetch(fetcher) };
}
```

What the real library adds: garbage collection of unused entries (`gcTime`), retries with
backoff, refetch on focus/reconnect, cancellation, pagination/infinite queries, mutations
and invalidation, Suspense mode, devtools, SSR hydration.

### Others to rebuild (already in the notes)

| Mini library | Where |
|---|---|
| Redux `createStore` + `useSyncExternalStore` binding | [notes 15 §7](../notes/15-architecture-patterns-and-state.md#7-central-state-the-flux--redux-model) |
| `useState` via hook slots | [notes 14 §8](../notes/14-from-vanilla-to-react.md#8-hooks-why-the-rules-exist) |
| Signals (`signal` + `effect`) | [notes 14 §13](../notes/14-from-vanilla-to-react.md#13-other-reactivity-models) |
| `createElement` + `render` | [notes 14 §14](../notes/14-from-vanilla-to-react.md#14-build-a-tiny-react-to-explain-the-idea) |
| History router | [notes 16 §3](../notes/16-spa-mpa-routing-and-rendering.md#3-how-client-side-routing-works-no-library) |
| Typed event bus | [notes 15 §8](../notes/15-architecture-patterns-and-state.md#8-how-one-part-of-the-app-talks-to-another) |

## 7. Ecosystem map

| Area | Common choices | Know |
|---|---|---|
| Framework / meta-framework | Next.js, React Router (framework mode), TanStack Start, Vite SPA | When SSR/RSC vs SPA ([notes 16 §8](../notes/16-spa-mpa-routing-and-rendering.md#8-choosing-an-approach)) |
| Routing | React Router, TanStack Router, Next.js App Router | Nested layouts, loaders, code splitting |
| Data fetching | TanStack Query, RTK Query, SWR, Apollo, urql | Caching, invalidation, optimistic updates |
| State | Redux Toolkit, Zustand, Jotai, XState | §5 |
| Forms + validation | React Hook Form, Zod | Uncontrolled inputs, schema validation shared with the server |
| Styling | CSS Modules, Tailwind, vanilla-extract, styled-components | Runtime CSS-in-JS costs and RSC compatibility |
| Accessible UI primitives | Radix, React Aria, Headless UI | Headless pattern |
| Testing | Vitest, React Testing Library, MSW, Playwright | Test behavior, mock the network |
| Build | Vite, Next.js (Turbopack), Rspack | [notes 19 §1](../notes/19-build-deploy-and-scale.md#1-what-a-production-build-does) |

## 8. Other frameworks in one breath each

| Framework | Reactivity | Rendering | One-liner to say |
|---|---|---|---|
| **React** | State setters trigger re-render of the component subtree | Virtual DOM + Fiber, concurrent | "UI as a function of state; explicit, flexible, huge ecosystem." |
| **Vue 3** | Proxy-based reactive objects/`ref`s with dependency tracking; `computed` | Compiler-optimized virtual DOM (Vapor mode removes it) | "Fine-grained tracking with templates; less manual memoization." |
| **Angular** | Signals (`signal`, `computed`, `effect`), RxJS for streams; moving to zoneless change detection | Compiled templates, DI-centric | "Batteries-included framework with DI, router, forms, strong conventions." |
| **Svelte 5** | Runes (`$state`, `$derived`, `$effect`) compiled to fine-grained updates | Compiler, no virtual DOM | "The compiler writes the DOM updates for you." |
| **Solid** | Signals; components run **once** | No virtual DOM, direct DOM bindings | "React-like JSX with signal-level precision." |

Common follow-up: *"Why do signals avoid re-renders?"* — each signal knows its exact
subscribers, so a change updates only those DOM nodes/effects; React instead re-runs
component functions and diffs.

## 9. Readiness gate — start applying

Start applying when **every** box is checked.

### Technical

- [ ] Exit gates of stages 1–6 passed.
- [ ] 25/30 framework trivia above answered correctly with reasons, cold.
- [ ] Mini Zustand and mini React Query rebuilt from memory and used in a small app.
- [ ] I can pick and justify the state tool for: cart, filters, user profile, theme, a wizard, a form.
- [ ] I can explain SSR vs CSR vs RSC and hydration without notes.
- [ ] One real or sample app shows: routing, TanStack Query (or RTK Query), a client store, a form, tests.

### Mock interviews

- [ ] One JS/async mock (stages 2–3) passed.
- [ ] One DSA mock (stage 4): two mediums at 9+/12.
- [ ] One machine-coding mock (stages 5–6) scored with no "absent" rubric areas.
- [ ] One React/state trivia mock: 30 minutes of rapid questions with follow-ups.

### Story and materials

- [ ] Resume: every bullet has a measurable outcome and a story you can defend for 5 minutes.
- [ ] Two-minute "tell me about yourself" rehearsed ([FINAL-REVISION.md §11](../FINAL-REVISION.md#11-project-defence-and-managerial-round)).
- [ ] Six STAR stories written ([behavioral bank](../question-bank/08-behavioral.md)).
- [ ] Project deep-dive script rehearsed (architecture, your contributions, trade-offs, what you'd change).
- [ ] Three questions to ask each interviewer.

### Application setup

- [ ] Target list of companies grouped by interview style (DSA-heavy, machine-coding-heavy, product/system design).
- [ ] For each application, map the job description to stages: which rounds are likely, and what to revise first.
- [ ] Apply to lower-priority companies first to warm up, then priority ones.
- [ ] After every interview: write down every question asked within an hour and add misses to the weak-spot log in [PLAN.md](../PLAN.md).

Continue [stage 8](stage-8-system-design-hld.md) and [stage 9](stage-9-senior-decisions-and-deployment.md)
while interviewing.

## 10. Practice set (graded)

1. Answer T1–T30 aloud; record and replay the ones you hesitated on.
2. Find and fix a stale closure, an effect loop and a context re-render storm in a small app.
3. Refactor a component storing derived state into one that derives it.
4. Build a todo app three ways: `useReducer` + Context, Zustand, Redux Toolkit. Compare code size and re-renders in the Profiler.
5. Move server data from a Redux slice into TanStack Query; add optimistic toggle with rollback.
6. Put filters and pagination into the URL; verify refresh and Back/Forward.
7. Rebuild mini Zustand, mini React Query and `createSelector` from memory.
8. Build a Next.js page with a Server Component fetching data and a client component island; explain what JS ships.
9. Write RTL + MSW tests for a component that fetches data (loading, success, error).
10. Explain React vs Vue vs Angular vs Svelte vs Solid reactivity in two minutes.

## 11. Common mistakes that lose points

- "Use Redux for everything" — or "never use Redux" — without reasons.
- Putting server responses into a global store and hand-writing loading flags/caching.
- Context value as a new object each render; one giant context.
- Effects for derived data (`useEffect(() => setFiltered(...))`).
- Not knowing what triggers a re-render or why hooks have rules.
- Confusing SSR with Server Components; claiming RSC "replaces" client components.
- Treating `useMemo` as a semantic guarantee rather than a performance hint.

Previous: [Stage 6](stage-6-optimized-components.md) · Next: [Stage 8 — HLD of large systems](stage-8-system-design-hld.md)
