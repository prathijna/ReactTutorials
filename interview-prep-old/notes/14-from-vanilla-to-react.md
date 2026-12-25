# 14 — From vanilla JS to React: when and why a library comes in

## 1. The core problem every UI library solves

In vanilla JS you write **imperative** code: "find this node, change that text, add
this class". Every state change needs a matching DOM change — and you must remember
all of them.

```js
// Imperative: you keep DOM and state in sync by hand
let count = 0;
button.addEventListener('click', () => {
  count++;
  label.textContent = `Count: ${count}`;
  resetButton.disabled = count === 0;
  badge.hidden = count < 10;          // forget one line → UI shows stale state
});
```

Libraries let you write **declarative** code: describe what the UI should look like
**for a given state**, and the library figures out the DOM operations.

```jsx
function Counter() {
  const [count, setCount] = useState(0);
  return (
    <>
      <button onClick={() => setCount(c => c + 1)}>Count: {count}</button>
      <button disabled={count === 0} onClick={() => setCount(0)}>Reset</button>
      {count >= 10 && <span className="badge">Big number!</span>}
    </>
  );
}
```

**UI = f(state).** That single idea is the reason React, Vue, Svelte, Solid and
Angular exist.

## 2. When does a library come into the picture?

| Stay vanilla (or tiny libs) when… | Reach for a UI library/framework when… |
|---|---|
| Mostly static content, a few widgets | Many interactive views share and change state |
| A small embeddable widget where bundle size is critical | Multiple developers need consistent component patterns |
| Progressive enhancement on server-rendered pages | Client-side routing, forms, data caching, complex state |
| Learning or prototyping a browser API | You need an ecosystem: testing, a11y components, design systems |

Library vs framework: **React is a UI library** — you choose routing (React Router),
data fetching (TanStack Query), state (Zustand/Redux) and build tooling.
**Next.js**, **React Router framework mode**, **Angular** and **Nuxt** are
**frameworks** that make those choices and also handle server rendering and builds.

## 3. JSX is just function calls producing objects

```jsx
<button className="primary" onClick={save}>Save</button>
```

compiles (automatic JSX runtime) to roughly:

```js
jsx('button', { className: 'primary', onClick: save, children: 'Save' });
```

which returns a plain description object — a **React element**:

```js
{ type: 'button', key: null, props: { className: 'primary', onClick: save, children: 'Save' } }
```

Components are functions that return these descriptions. Nothing has touched the
DOM yet.

## 4. Render and commit

```mermaid
flowchart LR
  T[Trigger<br/>initial mount or setState] --> R[Render phase<br/>call components, build new tree,<br/>diff with previous: reconciliation]
  R --> C[Commit phase<br/>apply minimal DOM changes,<br/>attach refs, run useLayoutEffect]
  C --> P[Browser paints]
  P --> E[useEffect callbacks run]
```

- **Render phase** — pure computation. React calls your component functions and
  compares the new element tree with the previous one. Can be paused, interrupted
  and restarted in concurrent rendering, so **render must be pure** (no side effects).
- **Commit phase** — synchronous. React applies the DOM mutations, sets refs, runs
  layout effects. Then the browser paints, and passive effects (`useEffect`) run.

"Rendering" in React means *calling your component*, not *updating the DOM*. A render
can produce zero DOM changes.

## 5. Reconciliation (the diff)

A general tree diff is O(n³); React uses heuristics to make it O(n):

1. **Different element type** at the same position (`<div>` → `<section>`, `<A>` → `<B>`)
   → destroy the old subtree (state lost) and mount a new one.
2. **Same type** → keep the DOM node / component instance, update changed props.
3. **Lists** → match children by **`key`**.

```jsx
{todos.map(todo => <TodoRow key={todo.id} todo={todo} />)}
```

Index keys break when items are inserted, removed or reordered: state (input text,
focus, checkbox) sticks to the wrong row. Use stable IDs. Changing a key on purpose
(`<Form key={userId} />`) is a clean way to **reset** a component's state.

## 6. Fiber — how React makes rendering interruptible

- A **fiber** is a JS object for each component/element: its type, props, state,
  hooks, effects, and pointers to `child`, `sibling` and `return` (parent).
- The tree becomes a linked structure React can walk **one unit at a time** in a loop
  instead of deep recursion — so it can **pause** between units.
- **Double buffering**: the `current` tree is what's on screen; React builds a
  `workInProgress` tree and swaps them at commit.
- **Lanes** encode priority. A click/keypress (discrete, urgent) can interrupt a
  low-priority transition render; the interrupted work is discarded and redone.
- In the browser, React's scheduler works in ~5 ms slices and continues in a new task
  via `MessageChannel`, letting the browser handle input and paint in between
  ([page 04](04-event-loop-and-scheduling.md)).

## 7. When does a component re-render?

1. Its **state** changes (`setState` with a value that is not `Object.is`-equal).
2. Its **parent** re-renders (by default children re-render too, props changed or not).
3. A **context** it reads changes value.
4. An external store it subscribes to (via `useSyncExternalStore`) changes.

Props changing is not itself a trigger — props only change because a parent rendered.

Avoiding wasted renders: move state down / lift content up (`children` as props),
split contexts, `React.memo` + stable props (`useMemo`, `useCallback`). The **React
Compiler** (stable since late 2025) adds this memoization automatically at build time
when your code follows the Rules of React.

## 8. Hooks: why the rules exist

Hooks are stored **in call order** in a list attached to the component's fiber.
React has no names for them — only positions. Calling a hook conditionally shifts the
positions and mixes up state. Hence: call hooks at the top level, in the same order,
only from components or custom hooks.

A toy version shows the mechanism:

```js
let hooks = [];
let index = 0;

function useState(initial) {
  const i = index++;
  if (hooks[i] === undefined) hooks[i] = initial;
  const setState = next => {
    hooks[i] = typeof next === 'function' ? next(hooks[i]) : next;
    rerender();
  };
  return [hooks[i], setState];
}

function rerender() {
  index = 0;           // reset position before every render
  App();
}
```

## 9. State updates: snapshots, batching, functional updates

```jsx
function Counter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);       // count is a snapshot (0) → queue "set to 1"
    setCount(count + 1);       // still 0 → queue "set to 1"
    setCount(c => c + 1);      // function receives the queued value (1) → 2
    console.log(count);        // 0 — state doesn't change until the next render
  }
  // After the click: ONE re-render, count === 2
}
```

- **Snapshot**: each render sees its own constant `state` values.
- **Automatic batching (React 18+)**: all updates in the same event, timeout or
  promise callback are applied in one render.
- **Functional updates** (`c => c + 1`) avoid stale values and stale closures.
- `flushSync(() => setX(...))` forces an immediate commit — rarely needed.

## 10. Effects

| | `useEffect` | `useLayoutEffect` |
|---|---|---|
| Runs | After paint (usually) | After DOM mutation, **before paint** |
| Blocks paint | No | Yes |
| Use | Subscriptions, fetching, timers, analytics | Measure layout then synchronously adjust (tooltips) |

```jsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then(r => r.json())
    .then(setUser)
    .catch(err => { if (err.name !== 'AbortError') setError(err); });
  return () => controller.abort();       // cleanup: before re-run and on unmount
}, [id]);                                 // re-run when id changes
```

- In development **StrictMode** mounts, unmounts and re-mounts components once to
  surface missing cleanup.
- **You might not need an effect**: derive values during render; handle user actions
  in event handlers; use a data library for fetching.

## 11. Concurrent features

```jsx
function SearchPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);           // lags behind during heavy renders
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState('all');

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />   {/* urgent: stays responsive */}
      <button onClick={() => startTransition(() => setTab('reports'))}>  {/* non-urgent */}
        Reports {isPending && '…'}
      </button>
      <Suspense fallback={<Spinner />}>
        <HeavyResults query={deferredQuery} tab={tab} />
      </Suspense>
    </>
  );
}
```

- `startTransition` / `useTransition` — mark updates as interruptible, keep old UI
  visible while the new one renders.
- `useDeferredValue` — render with an older value first, then catch up.
- `Suspense` — show a fallback while children wait for code (`React.lazy`) or data
  (a Suspense-enabled data source).

## 12. React 19 additions worth naming

| Feature | What it does |
|---|---|
| **Actions** | Async functions in transitions; pending/error/optimistic state handled for you |
| `useActionState` | State + pending flag for a form action |
| `useOptimistic` | Show the expected result immediately; roll back on failure |
| `use(promise / context)` | Read a promise (suspends) or context, even conditionally |
| `<form action={fn}>` | Forms call functions; works with server actions in frameworks |
| `ref` as a prop | No more `forwardRef` for function components |
| Document metadata | `<title>`/`<meta>` inside components hoist to `<head>` |
| **Server Components** | Components that run only on the server (framework required, e.g. Next.js) — [page 16](16-spa-mpa-routing-and-rendering.md) |

## 13. Other reactivity models

| Model | Libraries | How updates reach the DOM |
|---|---|---|
| Virtual DOM diff | React, Preact, Vue (compiler-assisted) | Re-run component → diff trees → patch |
| Fine-grained signals | Solid, Preact Signals, Angular signals, Vue refs, Svelte 5 runes | Each value knows exactly which DOM nodes/effects depend on it |
| Compile-time | Svelte | Compiler generates direct DOM update code |

A tiny signal system — the idea behind Solid/Angular/Vue reactivity:

```js
let currentEffect = null;

function signal(value) {
  const subscribers = new Set();
  return {
    get() {
      if (currentEffect) subscribers.add(currentEffect);   // track who reads me
      return value;
    },
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      [...subscribers].forEach(run => run());               // notify only dependents
    },
  };
}

function effect(fn) {
  const run = () => {
    const previous = currentEffect;
    currentEffect = run;
    try { fn(); } finally { currentEffect = previous; }
  };
  run();
}

const count = signal(0);
effect(() => { label.textContent = `Count: ${count.get()}`; }); // only this text updates
count.set(1);
```

## 14. Build a tiny "React" to explain the idea

```js
function h(type, props, ...children) {
  return { type, props: { ...props, children: children.flat() } };
}

function render(vnode, container) {
  if (vnode == null || vnode === false) return;
  if (typeof vnode === 'string' || typeof vnode === 'number') {
    container.append(document.createTextNode(String(vnode)));
    return;
  }
  if (typeof vnode.type === 'function') {               // component = function returning vnodes
    render(vnode.type(vnode.props), container);
    return;
  }
  const el = document.createElement(vnode.type);
  for (const [key, value] of Object.entries(vnode.props)) {
    if (key === 'children') continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
    else el.setAttribute(key, value);
  }
  vnode.props.children.forEach(child => render(child, el));
  container.append(el);
}

const Greeting = ({ name }) => h('p', null, 'Hello, ', name);
render(h('div', { class: 'card' }, h(Greeting, { name: 'Asha' })), document.body);
```

What real React adds on top: diffing instead of rebuilding, keys, state and hooks
per fiber, batching, scheduling, effects, synthetic events with delegation at the root,
error boundaries, server rendering and hydration.

## 15. Interview checks

1. Imperative vs declarative UI — show both for a counter.
2. When would you **not** use React?
3. What does JSX compile to? What is a React element?
4. Explain render phase vs commit phase. Why must render be pure?
5. How does reconciliation work? Why are keys important? Why are index keys risky?
6. What is Fiber, and how does it make rendering interruptible?
7. List what triggers a re-render. How do you prevent unnecessary ones?
8. Why do hooks have rules?
9. Predict the output of the triple `setCount` example and explain batching.
10. `useEffect` vs `useLayoutEffect`? Why does StrictMode run effects twice in dev?
11. `useTransition` vs `useDeferredValue`?
12. Virtual DOM vs signals — trade-offs?

Previous: [13 — BOM, storage and device APIs](13-bom-storage-and-device-apis.md) · Next: [15 — Architecture, patterns and state](15-architecture-patterns-and-state.md)
