# React questions from real interview experiences: hooks, state and performance

Back to the [index](README.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- Blocks that start with `// File:` are complete. Paste one into `src/App.tsx` of a
  `react-ts` sandbox and it runs. Several log to the console, so keep it open.
- Other blocks are short fragments that show one idea.

| # | Question | Repeats |
|---|---|---|
| R1 | `useState` vs `useRef` | +1 |
| R2 | How `useEffect` works, and class lifecycle methods | +3 |
| R3 | What `useCallback` does and when it is useful | +5 |
| R4 | When `useMemo` helps and when it is overhead | +5 |
| R5 | Tracking the previous value of a prop | +1 |
| R6 | Props and prop drilling | +3 |
| R7 | Context API vs Redux | +7 |
| R8 | Why a Context update re-renders every consumer | +1 |
| R9 | Persisting Redux state after a refresh | |
| R10 | Where server data should live | +1 |
| R11 | A list of 10,000 rows lags while typing | +5 |
| R12 | Debounce or `useDeferredValue` | +1 |
| R13 | What to measure to prove a fix worked | +3 |
| R14 | Form validation in React | +1 |
| R15 | How React Hook Form simplifies forms | |
| R16 | How SSR works, SSR vs CSR, Next.js optimisation | +4 |

---

### [+1] R1. `useState` vs `useRef`: what is the difference?

**Say this:** "Both keep a value between renders. Changing state with the setter triggers
a re-render, and the new value appears in the next render, so I use state for anything the
screen depends on. A ref is a plain object with a `current` property. Changing it does
not re-render, and the new value is readable immediately, so I use refs for DOM elements,
timer ids, and values I need to remember but not display."

| | `useState` | `useRef` |
|---|---|---|
| Changing it re-renders | Yes | No |
| New value available | In the next render | Immediately |
| How to change | Setter function only | Assign to `ref.current` |
| Use for | Data shown in the UI | DOM nodes, timer ids, previous or latest values |

```tsx
// File: StateVsRef.tsx
import { useEffect, useRef, useState } from 'react';

export default function StateVsRef() {
  const [stateCount, setStateCount] = useState(0);
  const refCount = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    console.log('rendered');                    // runs after every render
  });

  const addToRef = () => {
    refCount.current += 1;                      // changes immediately, but nothing re-renders
    console.log('ref is now', refCount.current);
  };

  return (
    <main>
      {/* The ref is shown only to prove the screen goes stale. Do not display refs in real code. */}
      <p>
        State: {stateCount} | Ref: {refCount.current}
      </p>
      <button type="button" onClick={() => setStateCount(count => count + 1)}>
        Add to state
      </button>{' '}
      <button type="button" onClick={addToRef}>
        Add to ref
      </button>
      <p>
        <input ref={inputRef} placeholder="Focus me with the button" />{' '}
        <button type="button" onClick={() => inputRef.current?.focus()}>
          Focus the input
        </button>
      </p>
    </main>
  );
}
```

Click "Add to ref" three times: the console shows 1, 2, 3 but the screen still says
`Ref: 0`. Click "Add to state" once: the component re-renders and the screen catches up to
`Ref: 3`.

**Tricky follow-ups**

- **Why does `console.log(count)` right after `setCount` show the old value?** State is a
  snapshot for that render. The setter schedules a new render. It does not change the
  variable you already have.
- **Three `setCount(count + 1)` calls in a row add only 1.** All three read the same
  snapshot. Use the updater form, `setCount(c => c + 1)`, when the next value depends on
  the previous one.

```tsx
const [count, setCount] = useState(0);

const addThreeWrong = () => {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);            // count becomes 1: every call used the same snapshot
};
const addThreeRight = () => {
  setCount(c => c + 1);
  setCount(c => c + 1);
  setCount(c => c + 1);           // count becomes 3
};
```

- **Mutating state does not re-render.** `user.name = 'x'; setUser(user)` passes the same
  object, so React sees no change. Create a new object: `setUser({ ...user, name: 'x' })`.
- **Expensive initial value.** `useState(() => readFromStorage())` runs the function only
  on the first render. `useState(readFromStorage())` runs it on every render.
- **Why not a normal variable instead of a ref?** A local variable is recreated on every
  render. A module-level variable is shared by every instance of the component.
- **Latest value inside an old callback.** A timer or listener created once sees old
  state. Keep the latest value in a ref and read `ref.current` inside the callback.
- **Do not read or write `ref.current` during render** (except to initialise it). Do it
  in event handlers and effects.

---

### [+3] R2. How does `useEffect` work? How did class components handle lifecycle methods?

**Say this:** "`useEffect` lets a component synchronise with something outside React,
such as a network request, a subscription or a timer. The effect runs after React has
updated the screen. The dependency array controls when it runs again: no array means after
every render, an empty array means once after the first render, and `[a, b]` means after
the first render and whenever `a` or `b` changes. If the effect returns a function, React
calls it as cleanup before the next run and when the component unmounts. Class components
split this across `componentDidMount`, `componentDidUpdate` and `componentWillUnmount`.
One effect with a cleanup replaces all three."

| Class component | Function component |
|---|---|
| `constructor` (initial state) | `useState(initialValue)` |
| `componentDidMount` | `useEffect(() => { ... }, [])` |
| `componentDidUpdate(prevProps)` | `useEffect(() => { ... }, [value])` |
| `componentWillUnmount` | The function returned from the effect |
| `shouldComponentUpdate`, `PureComponent` | `React.memo` |
| `getDerivedStateFromProps` | Calculate the value during render |
| `componentDidCatch` | No hook. Error boundaries are still classes. |

```tsx
// File: EffectLifecycle.tsx
import { useEffect, useState } from 'react';

function PlayerStatus({ playerId }: { playerId: number }) {
  useEffect(() => {
    console.log(`connect to player ${playerId}`);          // after mount, and after playerId changes
    return () => {
      console.log(`disconnect from player ${playerId}`);   // before the next run, and on unmount
    };
  }, [playerId]);

  useEffect(() => {
    console.log('mounted');                                // once, after the first render
    return () => console.log('unmounted');
  }, []);

  return <p>Watching player {playerId}</p>;
}

export default function App() {
  const [playerId, setPlayerId] = useState(1);
  const [visible, setVisible] = useState(true);
  return (
    <main>
      {visible && <PlayerStatus playerId={playerId} />}
      <button type="button" onClick={() => setPlayerId(id => id + 1)}>
        Next player
      </button>{' '}
      <button type="button" onClick={() => setVisible(value => !value)}>
        {visible ? 'Unmount' : 'Mount'}
      </button>
    </main>
  );
}
```

Console output:

| Action | Logs |
|---|---|
| Page loads | `connect to player 1`, `mounted` |
| Click "Next player" | `disconnect from player 1`, `connect to player 2` |
| Click "Unmount" | `disconnect from player 2`, `unmounted` |

The same thing as a class:

```tsx
class PlayerStatus extends React.Component<{ playerId: number }> {
  componentDidMount() {
    connect(this.props.playerId);
  }
  componentDidUpdate(prevProps: { playerId: number }) {
    if (prevProps.playerId !== this.props.playerId) {      // easy to forget this check
      disconnect(prevProps.playerId);
      connect(this.props.playerId);
    }
  }
  componentWillUnmount() {
    disconnect(this.props.playerId);
  }
  render() {
    return <p>Watching player {this.props.playerId}</p>;
  }
}
```

**Tricky follow-ups**

- **Why does my effect run twice on mount?** In development, StrictMode runs setup,
  cleanup, then setup again to check that your cleanup is correct. It does not happen in
  production. Fix the cleanup. Do not hide it with a "has run" flag.
- **Infinite loop.** An effect that sets state and has no dependency array, or depends on
  an object or function created during render, runs after every render and triggers
  another render.

```tsx
const options = { page };                    // a new object on every render
useEffect(() => {
  setData(load(options));                    // sets state → re-render → new options → effect runs again
}, [options]);
// Fix: depend on the primitive value instead: [page]
```

- **Can the effect function be `async`?** No. An async function returns a promise, and
  React expects nothing or a cleanup function. Define an async function inside and call it.
- **Missing dependency.** The effect keeps using values from an old render (a stale
  closure). Include every value the effect reads, or use the updater form of `setState`.
- **Which values does cleanup see?** The props and state of the render that created that
  effect, not the latest ones.
- **`useEffect` vs `useLayoutEffect`.** `useLayoutEffect` runs before the browser paints.
  Use it only to measure layout or to avoid a visible flicker.
- **When do you not need an effect?** For values you can calculate during render, and for
  work caused by a user action, which belongs in the event handler.

---

### [+5] R3. What does `useCallback` do, and when is it useful?

**Say this:** "A function written inside a component is a new function object on every
render. `useCallback` gives me the same function reference between renders until its
dependencies change. It does not make the function faster. It only matters when something
compares the reference: a child wrapped in `React.memo`, or a dependency array of
`useEffect` or `useMemo`. Without one of those, `useCallback` only adds work."

```tsx
// File: MemoDemo.tsx
import { memo, useCallback, useMemo, useState } from 'react';

const AddButton = memo(function AddButton({ label, onAdd }: { label: string; onAdd: () => void }) {
  console.log(`render button: ${label}`);
  return (
    <button type="button" onClick={onAdd}>
      {label}
    </button>
  );
});

function slowTotal(numbers: number[]) {
  console.log('calculating total');
  return numbers.reduce((sum, n) => sum + n, 0);
}

export default function MemoDemo() {
  const [numbers, setNumbers] = useState([1, 2, 3]);
  const [text, setText] = useState('');

  // Same function on every render, so the memo child can skip rendering
  const addStable = useCallback(() => setNumbers(list => [...list, list.length + 1]), []);
  // New function on every render, so memo cannot help
  const addUnstable = () => setNumbers(list => [...list, list.length + 1]);

  // Recalculated only when numbers changes, not when you type
  const total = useMemo(() => slowTotal(numbers), [numbers]);

  return (
    <main>
      <input value={text} onChange={event => setText(event.target.value)} placeholder="Type here" />
      <p>Total: {total}</p>
      <AddButton label="with useCallback" onAdd={addStable} />{' '}
      <AddButton label="without useCallback" onAdd={addUnstable} />
    </main>
  );
}
```

Type in the input and watch the console. Each keystroke logs only
`render button: without useCallback`. The button with the stable callback is skipped, and
`calculating total` does not appear.

**Tricky follow-ups**

- **`useCallback` without `React.memo` on the child does nothing useful.** The child
  re-renders anyway, because a parent re-render re-renders its children by default.
- **`React.memo` without `useCallback` also fails** when you pass a function, object or
  array created during render. One unstable prop defeats the memo.
- **Stale closure.** With `useCallback(() => save(form), [])`, the function keeps the
  first `form` forever. List the dependencies, or use the updater form of `setState`.
- **Relationship to `useMemo`.** `useCallback(fn, deps)` is the same as
  `useMemo(() => fn, deps)`. One caches a function, the other caches a result.
- **Should you wrap every function?** No. Each one costs a dependency comparison, memory
  and readability. Add it where a measurement or a dependency array needs it.
- **React Compiler.** Newer React tooling can add this memoisation automatically at build
  time, which makes manual `useCallback` and `useMemo` less necessary.

---

### [+5] R4. When does `useMemo` help, and when is it just overhead?

**Say this:** "`useMemo` caches the result of a calculation between renders until its
dependencies change. It helps in two cases: the calculation is measurably slow, like
filtering or sorting thousands of rows, and its inputs change less often than the
component renders; or I need a stable object or array reference for a memoised child or a
dependency array. It is overhead when the calculation is cheap, when the dependencies
change on almost every render, or when nothing compares the reference. I measure first."

```tsx
// Helps: expensive, and query changes far less often than the component renders
const visiblePlayers = useMemo(
  () => players.filter(p => p.name.toLowerCase().includes(query.toLowerCase())).toSorted((a, b) => b.chips - a.chips),
  [players, query],
);

// Helps: a stable object for a React.memo child or an effect dependency
const chartOptions = useMemo(() => ({ color: theme.primary, animated: true }), [theme.primary]);

// Overhead: joining two strings is cheaper than remembering and comparing dependencies
const fullName = useMemo(() => `${firstName} ${lastName}`, [firstName, lastName]);
const fullNameSimple = `${firstName} ${lastName}`;
```

| Tool | Caches | Use when |
|---|---|---|
| `useMemo` | A calculated value | Slow calculation, or a stable object/array is needed |
| `useCallback` | A function reference | The function goes to a memo child or a dependency array |
| `React.memo` | A component's rendered output | The component re-renders often with the same props |

**Tricky follow-ups**

- **How do you know a calculation is slow?** Wrap it in `console.time` and
  `console.timeEnd`, or use the React Profiler. Around a millisecond or more, on a
  component that renders often, is worth caching. Test with CPU throttling, because your
  laptop is faster than users' phones.
- **Dependencies that change every render** make it useless: an object created in render,
  or a `children` prop. The cache is rebuilt each time and you pay for the comparison too.
- **Is the cache guaranteed?** No. React treats it as a performance hint and may discard
  it. Code must still be correct if the calculation runs again.
- **No side effects inside `useMemo`.** It runs during render. Requests and subscriptions
  belong in effects or event handlers.
- **`sort` mutates.** Sorting props or state inside `useMemo` changes the original array.
  Use `toSorted`, or copy first with `[...list].sort()`.
- **Better than memoising:** move state down so fewer components re-render, or pass
  expensive parts as `children` so they do not re-render at all.

---

### [+1] R5. How do you track the previous value of a prop, and why can storing it in state cause extra renders?

**Say this:** "I store it in a ref and update the ref in an effect. Effects run after
render, so during render the ref still has the value from the previous render, and
changing a ref does not cause a render. If I kept it in state and set it in an effect,
each change would render twice: once for the new prop and once for the `setState`."

```tsx
function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;        // after render: remember the value for next time
  });
  return ref.current;           // during render: still the previous render's value
}
```

The full runnable version, its trap (it is the previous render's value, not the previous
different value) and the alternative are in [C6](04-coding-questions.md).

---

### [+3] R6. What are props? What is prop drilling, and how do you avoid it?

**Say this:** "Props are the inputs a parent passes to a child. They are read-only: data
flows down, and the child asks the parent to change something by calling a callback prop.
Prop drilling is passing a prop through several components that do not use it, only so a
deep child can receive it. It makes the middle components noisy and harder to change. I
fix it in this order: restructure with composition so the middle layers receive ready-made
elements as `children`, keep state closer to where it is used, use Context for values
that are truly global and change rarely, and use a store when shared state changes often."

```tsx
// Drilling: Layout and Sidebar do not use `user`. They only pass it on.
function App() {
  return <Layout user={user} />;
}
function Layout({ user }: { user: User }) {
  return <Sidebar user={user} />;
}
function Sidebar({ user }: { user: User }) {
  return <Avatar user={user} />;
}

// Fix 1, composition: build the element where the data is and hand it down
function App() {
  return <Layout sidebar={<Sidebar><Avatar user={user} /></Sidebar>} />;
}
function Layout({ sidebar }: { sidebar: ReactNode }) {
  return <div className="layout">{sidebar}</div>;          // no knowledge of user
}

// Fix 2, context: any component below the provider can read the value
const UserContext = createContext<User | null>(null);
function App() {
  return (
    <UserContext.Provider value={user}>
      <Layout />
    </UserContext.Provider>
  );
}
function Avatar() {
  const user = useContext(UserContext);
  return <img alt={user?.name} src={user?.avatarUrl} />;
}
```

**Tricky follow-ups**

- **Is prop drilling always bad?** No. Two or three levels of explicit props are easier to
  follow than context. It is a problem when many layers pass many props they do not use.
- **Why are props read-only?** One-way data flow makes it clear who owns the data. If a
  child changed its props, the parent's state and the screen would disagree.
- **Props vs state.** Props come from the parent and the component cannot change them.
  State is owned by the component and changed with its setter.
- **How does a child send data to the parent?** The parent passes a function, and the
  child calls it: `<SearchBox onSearch={setQuery} />`.
- **Downsides of Context.** Components become tied to a provider, which makes them harder
  to reuse and test, and every consumer re-renders when the value changes (see R8).
- **`children` is a prop.** It is whatever you put between the opening and closing tags.
- **`key` is not a prop.** The component cannot read it. Pass a separate `id` prop if the
  component needs the value.

---

### [+7] R7. Context API vs Redux: what are the differences?

Asked as: "Context API vs. Redux: what are their differences?", "Context vs Redux: what
changes once many components share the state?"

**Say this:** "Context is not state management. It is a way to pass a value down the tree
without props. The state still lives in `useState` or `useReducer`, and every consumer
re-renders when the value changes. Redux is a state container: one store outside the
component tree, changes described by actions and applied by reducers, and components
subscribe with selectors so they re-render only when the slice they read changes. I use
Context for global values that change rarely, like theme, locale and the logged-in user.
Once many components share state that changes often, I want selectors, one place for the
update logic, and DevTools to see what changed and why, and that is where Redux Toolkit or
a small store like Zustand fits. Server data goes to TanStack Query or RTK Query instead."

| | Context API | Redux Toolkit |
|---|---|---|
| What it is | A way to pass a value down the tree | A state container with a single store |
| Re-renders | Every consumer, on any change to the value | Only components whose selected value changed |
| Update logic | Wherever the provider's state lives | Reducers, in one place |
| Debugging | React DevTools | Action log, state diff, time travel |
| Async and side effects | Do it yourself | Thunks, listeners, RTK Query |
| Setup | Built in | A library and some boilerplate |
| Best for | Theme, locale, auth user | Large shared state that changes often |

```tsx
// Redux Toolkit: the update logic lives in a slice
const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] as CartItem[] },
  reducers: {
    itemAdded(state, action: PayloadAction<CartItem>) {
      state.items.push(action.payload);       // looks like mutation. Immer turns it into an immutable update.
    },
  },
});

// This component re-renders only when the number of items changes
function CartBadge() {
  const count = useSelector((state: RootState) => state.cart.items.length);
  return <span>{count}</span>;
}

// Any component can request a change
function AddToCart({ item }: { item: CartItem }) {
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(cartSlice.actions.itemAdded(item))}>Add</button>;
}
```

**Tricky follow-ups**

- **Is Context plus `useReducer` the same as Redux?** It gives you reducers and a global
  value, but no selectors, no middleware and no DevTools. Every consumer still re-renders
  on every change.
- **Does Redux use Context?** Yes, but only to pass the store object down. The store
  reference never changes, so that context never triggers re-renders. Subscriptions do.
- **A `useSelector` that returns a new object** (`state => ({ a: state.a, b: state.b })`)
  re-renders on every store change, because the result is a new reference each time.
  Select primitives separately, pass `shallowEqual`, or use a memoised selector.
- **What should not go in Redux?** Form input state, open/closed flags used by one
  component, and server data that a query library can cache.
- **Do you still need Redux today?** Often not. A query library for server data plus
  Context or a small store for client state covers many apps. Redux earns its place in
  large apps with complex client-side state and many contributors.

**Redux Toolkit vs Zustand vs Context API: when would you use each?**

| | Context API | Zustand | Redux Toolkit |
|---|---|---|---|
| What it is | A built-in way to pass a value down the tree | A small store that you read with a hook | A full state container with conventions |
| Re-renders | Every consumer, on any change | Only components whose selected value changed | Only components whose selected value changed |
| Setup | None | One `create` call, no provider | A store, slices and a provider |
| DevTools and middleware | No | Optional | Built in |
| Server data | Use a query library | Use a query library | RTK Query is included |
| Choose it when | A few values that rarely change: theme, user, language | Shared client state without ceremony, in a small or medium app | A large app with many developers, complex updates, and a need for one strict pattern |

```tsx
// Zustand: a store is a hook. A component re-renders only when the value it selects changes.
const useCartStore = create<CartState>(set => ({
  items: [],
  add: item => set(state => ({ items: [...state.items, item] })),
}));

function CartBadge() {
  const count = useCartStore(state => state.items.length);
  return <span>{count}</span>;
}
```

The Zustand snippet follows its documentation and was not run here.

---

### [+1] R8. Why does a Context update re-render every consumer?

**Say this:** "When the `value` of a provider changes, React re-renders every component
that reads that context with `useContext`. It compares the value with `Object.is` and
has no idea which part of it each consumer uses, so there is no partial subscription.
`React.memo` does not stop it either, because memo only compares props. The most common
mistake is passing a new object literal as the value, which changes on every render of the
provider. I fix it by memoising the value, splitting one big context into smaller ones,
or using a store with selectors."

```tsx
// File: ContextRerender.tsx
import { createContext, memo, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

// One big context: every consumer re-renders when any field changes
const AppContext = createContext({ count: 0, theme: 'light' });

// Split contexts: a consumer re-renders only when its own value changes
const CountContext = createContext(0);
const ThemeContext = createContext('light');

const BigThemeLabel = memo(function BigThemeLabel() {
  const { theme } = useContext(AppContext);              // needs only theme
  console.log('render BigThemeLabel');                   // but renders on every count change, despite memo
  return <p>Theme from the big context: {theme}</p>;
});

const SplitThemeLabel = memo(function SplitThemeLabel() {
  const theme = useContext(ThemeContext);
  console.log('render SplitThemeLabel');                 // renders only when theme changes
  return <p>Theme from the split context: {theme}</p>;
});

function CountLabel() {
  const count = useContext(CountContext);
  return <p>Count: {count}</p>;
}

function Providers({ count, theme, children }: { count: number; theme: string; children: ReactNode }) {
  // Without useMemo this object would be new on every render of Providers
  const appValue = useMemo(() => ({ count, theme }), [count, theme]);
  return (
    <AppContext.Provider value={appValue}>
      <CountContext.Provider value={count}>
        <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
      </CountContext.Provider>
    </AppContext.Provider>
  );
}

export default function ContextDemo() {
  const [count, setCount] = useState(0);
  const [theme, setTheme] = useState('light');
  return (
    <Providers count={count} theme={theme}>
      <BigThemeLabel />
      <SplitThemeLabel />
      <CountLabel />
      <button type="button" onClick={() => setCount(value => value + 1)}>
        Add 1
      </button>{' '}
      <button type="button" onClick={() => setTheme(value => (value === 'light' ? 'dark' : 'light'))}>
        Toggle theme
      </button>
    </Providers>
  );
}
```

Click "Add 1": only `render BigThemeLabel` is logged. It does not use `count`, and it is
wrapped in `memo`, but it still renders because the context object changed. Click "Toggle
theme": both labels render, which is correct.

**Tricky follow-ups**

- **The object literal trap.** `<Ctx.Provider value={{ user, login }}>` creates a new
  object whenever the provider's component renders, so every consumer re-renders even if
  `user` did not change. Wrap the value in `useMemo` and the functions in `useCallback`.
- **Split state from actions.** Put the data in one context and the setter or `dispatch`
  in another. Components that only trigger updates then never re-render when data changes.
- **Do non-consumers re-render?** A context change re-renders consumers only. But if the
  provider's component re-renders because of its own state, its children re-render as
  usual unless they were passed in as `children` or are memoised.
- **Can you select part of a context?** Not with built-in Context. Use a store with
  selectors (Redux, Zustand), which are built on `useSyncExternalStore`.
- **Default value.** The argument to `createContext` is used only when there is no
  provider above. It is not an initial state.
- **Is Context slow?** No. It is the wrong tool for values that change many times a
  second, such as mouse position or text being typed.

---

### R9. How can you persist Redux state after a browser refresh?

**Say this:** "The Redux store lives in memory, so a refresh resets it. To keep it, I save
the part that should survive to browser storage and load it back when the store is
created. I can do that by hand with `preloadedState` and `store.subscribe`, or use
`redux-persist`, which does the saving, the reloading and a gate that delays rendering
until the saved state is back. I persist only what must survive, such as the cart or
preferences. Server data is refetched, and tokens do not go in `localStorage`."

```ts
// By hand: 1. read the saved state once, when the store is created
function loadState() {
  try {
    const saved = localStorage.getItem('app-state');
    return saved ? JSON.parse(saved) : undefined;
  } catch {
    return undefined;                       // storage blocked or broken JSON: start fresh
  }
}

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: loadState(),
});

// 2. save the slices worth keeping whenever the store changes
store.subscribe(() => {
  const { cart, preferences } = store.getState();
  localStorage.setItem('app-state', JSON.stringify({ cart, preferences }));
});
```

```tsx
// With redux-persist
const persistConfig = { key: 'root', storage, whitelist: ['cart', 'preferences'] };
const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({ reducer: persistedReducer });
export const persistor = persistStore(store);

root.render(
  <Provider store={store}>
    <PersistGate loading={<p>Loading…</p>} persistor={persistor}>
      <App />
    </PersistGate>
  </Provider>,
);
```

**Tricky follow-ups**

- **What should not be persisted?** Access tokens and personal data (any script on the
  page can read `localStorage`), server data that can be refetched, and temporary UI
  state such as open modals.
- **The state shape changed in a new release.** Old saved data no longer matches. Store a
  version number and migrate or discard old data (`redux-persist` has `version` and
  `migrate`).
- **Saving on every action is slow.** `JSON.stringify` and `localStorage` are
  synchronous. Throttle the save, and persist only small slices.
- **Storage can fail.** Private mode, a full quota (about 5MB) or disabled storage throw
  errors, so wrap reads and writes in `try`/`catch`.
- **Only JSON survives.** `Date`, `Map`, `Set` and functions do not come back as the same
  types.
- **Logout.** Clear the persisted state, or the next user on that browser sees it.
- **Several tabs.** Listen to the `storage` event to keep tabs in sync.
- **Server-side rendering.** There is no `localStorage` on the server, and the first
  client render must match the server HTML. Load persisted state after hydration.
- **`localStorage` vs `sessionStorage` vs IndexedDB.** `sessionStorage` lasts for the
  tab, `localStorage` until cleared, and IndexedDB is asynchronous and suits large data.

---

### [+1] R10. Where should server data live, and why not copy it into Redux?

**Say this:** "Server data is a cache of something the server owns. It can go stale, it
needs loading and error states, and it has to be refetched, deduplicated and invalidated
after a change. That is different from client state, such as which modal is open. I keep
server data in a server-state library like TanStack Query or RTK Query, where the cache is
the single source of truth and any component can ask for it by key. If I copy it into
Redux or `useState`, I have two copies that drift apart, and I end up hand-writing the
loading flags, caching and refetching that the library already does."

| Kind of state | Example | Where it should live |
|---|---|---|
| Server state | Players list, user profile | Query cache (TanStack Query, RTK Query, SWR) |
| Global client state | Theme, sidebar open, cart before checkout | Context, Zustand or Redux |
| Local UI state | Input text, open dropdown | `useState` in the component |
| URL state | Search term, page number, filters | Query string or route params |
| Form state | Field values and errors | The form (React Hook Form) |

```tsx
// One hook wraps the request. Every component that calls it shares one cache entry.
function usePlayers(search: string) {
  return useQuery({
    queryKey: ['players', search],                           // one cache entry per search term
    queryFn: ({ signal }) => fetchPlayers(search, signal),   // signal cancels requests nobody needs any more
    staleTime: 30_000,                                       // treat the data as fresh for 30 seconds
  });
}

function PlayersPage() {
  const { data, isPending, isError, error } = usePlayers('anu');
  if (isPending) return <p role="status">Loading…</p>;
  if (isError) return <p role="alert">{error.message}</p>;
  return <PlayersTable players={data} />;
}

// Anti-pattern: a second copy of the same data
const [players, setPlayers] = useState<Player[]>([]);
useEffect(() => {
  if (data) setPlayers(data);                                // extra render, and it can show old data
}, [data]);

// Instead, derive what you need from the cached data
const activePlayers = useMemo(() => data?.filter(player => player.active) ?? [], [data]);
```

**Tricky follow-ups**

- **When is copying server data correct?** When the user is editing it. A form's draft
  values are a deliberate separate copy, saved back with a mutation.
- **How does the list update after a create or delete?** Invalidate the query key so it
  refetches, or write the new item into the cache.
- **Two components request the same data at the same time.** The library sends one
  request and shares the result.
- **Where do filters and page numbers go?** In the URL, so the page can be shared,
  bookmarked and restored with the Back button. The URL value then becomes part of the
  query key.
- **Already using Redux?** RTK Query gives the same caching model inside Redux Toolkit.
- **What does `staleTime` control?** How long data counts as fresh. Stale data is still
  shown, and refetched in the background on mount, window focus or reconnect.

---

### [+5] R11. A list of 10,000 rows lags while typing. What do you check first?

**Say this:** "First I confirm the cause instead of guessing. I record the typing in the
React DevTools Profiler and look at which components render on each keystroke and how
long the commit takes. The usual finding is that the input's state lives in the same
component as the list, so every keystroke re-renders all 10,000 rows. Then I fix it in
order of cost. One: stop the unnecessary re-renders by memoising the list or moving the
input state into its own component. Two: make the filtering non-urgent with
`useDeferredValue`, so the input stays responsive. Three: render fewer DOM nodes with
virtualisation, so only the visible rows exist. Then I measure again."

```tsx
// File: BigList.tsx
import { memo, useDeferredValue, useMemo, useState } from 'react';
import type { UIEvent } from 'react';

type Player = { id: number; name: string };

const PLAYERS: Player[] = Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, name: `Player ${i + 1}` }));
const ROW_HEIGHT = 32;
const LIST_HEIGHT = 320;
const EXTRA_ROWS = 3;                                     // rows above and below, so fast scrolling does not flash
const VISIBLE_COUNT = Math.ceil(LIST_HEIGHT / ROW_HEIGHT) + EXTRA_ROWS * 2;

// Renders only the rows that are visible, however long the list is
const VirtualList = memo(function VirtualList({ items }: { items: Player[] }) {
  const [scrollTop, setScrollTop] = useState(0);
  const lastStart = Math.max(0, items.length - VISIBLE_COUNT);
  const first = Math.min(lastStart, Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - EXTRA_ROWS));
  const visible = items.slice(first, first + VISIBLE_COUNT);

  return (
    <div
      style={{ height: LIST_HEIGHT, overflowY: 'auto', border: '1px solid #ccc' }}
      onScroll={(event: UIEvent<HTMLDivElement>) => setScrollTop(event.currentTarget.scrollTop)}
    >
      {/* A tall empty box keeps the scrollbar the right size */}
      <div style={{ height: items.length * ROW_HEIGHT, position: 'relative' }}>
        {visible.map((player, index) => (
          <div
            key={player.id}
            data-row
            style={{ position: 'absolute', top: (first + index) * ROW_HEIGHT, height: ROW_HEIGHT, left: 0, right: 0 }}
          >
            {player.name}
          </div>
        ))}
      </div>
    </div>
  );
});

export default function BigList({ players = PLAYERS }: { players?: Player[] }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);          // the input updates first, the list follows

  const filtered = useMemo(
    () => players.filter(player => player.name.toLowerCase().includes(deferredQuery.toLowerCase())),
    [players, deferredQuery],
  );

  return (
    <main>
      <label htmlFor="filter">Filter players</label>{' '}
      <input id="filter" value={query} onChange={event => setQuery(event.target.value)} />
      <p>
        {filtered.length} players{query !== deferredQuery ? ' (updating…)' : ''}
      </p>
      <VirtualList items={filtered} />
    </main>
  );
}
```

Inspect the DOM while it runs: there are 16 row elements, not 10,000.

**Tricky follow-ups**

- **Why does `memo` on the list matter here?** `filtered` keeps the same reference until
  `deferredQuery` changes, so the urgent render caused by typing skips the list entirely.
  Without `memo`, `useDeferredValue` would not help.
- **Would `React.memo` on each row be enough?** It avoids re-rendering unchanged rows, but
  React still walks 10,000 elements and the browser still holds 10,000 DOM nodes. For
  long lists, render fewer rows.
- **Rows with different heights.** Fixed-height maths no longer works. Use a library that
  measures rows (TanStack Virtual, `react-window`, `react-virtuoso`).
- **What does virtualisation break?** Browser find-in-page, "select all", and screen
  reader list counts. Add list roles with `aria-setsize` and `aria-posinset`, or use
  pagination when those matter.
- **Is pagination simpler?** Yes, and often better for the user. Ask whether anyone needs
  10,000 rows on one screen.
- **The data comes from an API.** Filter and page on the server, and debounce the request
  (see [C2](04-coding-questions.md)).
- **Other causes to rule out:** index keys on a list that reorders, an expensive
  calculation inside each row, a context value that changes on every keystroke, and
  layout thrashing from reading sizes in a loop.

---

### [+1] R12. Debounce or `useDeferredValue`: how do you decide?

**Say this:** "They solve different problems. Debounce waits a fixed time and reduces how
often something happens, so I use it for network requests and other work outside React.
`useDeferredValue` does not reduce work and has no fixed delay. It marks a value as low
priority, so React renders the urgent update first, such as the input, and then re-renders
the slow part in the background, abandoning that render if the user types again. So for an
API call I debounce, and for a slow render of data I already have I defer. Sometimes I use
both."

| | Debounce | `useDeferredValue` |
|---|---|---|
| What it delays | Calling a function | Re-rendering with a new value |
| Delay | Fixed, for example 300ms | None fixed. Adapts to the device. |
| Reduces network calls | Yes | No |
| Can be interrupted | No, it just waits | Yes, React drops the outdated render |
| Use for | Search requests, autosave | Filtering or rendering a large local list |

```tsx
// Slow render of local data: defer the value
const deferredQuery = useDeferredValue(query);
const rows = useMemo(() => filterRows(allRows, deferredQuery), [allRows, deferredQuery]);

// Same idea when you own the state update: mark the update as a transition
const [isPending, startTransition] = useTransition();
const selectTab = (tab: Tab) => startTransition(() => setTab(tab));

// Network request: debounce, and cancel the previous request
useEffect(() => {
  const controller = new AbortController();
  const timer = setTimeout(() => searchPlayers(query, controller.signal).then(setResults), 300);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [query]);
```

**Tricky follow-ups**

- **`useDeferredValue` did nothing.** The slow component must be able to skip the urgent
  render: wrap it in `memo`, or compute with `useMemo` keyed on the deferred value.
- **Does `useDeferredValue` stop a request firing on every keystroke?** No. An effect
  that depends on the deferred value still runs for each value React finishes rendering.
- **`useDeferredValue` vs `useTransition`.** Use `useTransition` when you call the
  setter yourself. Use `useDeferredValue` when you only receive the value, for example
  as a prop.
- **Show that the list is out of date.** Compare `query !== deferredQuery`, or use
  `isPending`, and dim the old content.
- **Why not debounce the render too?** A fixed delay makes fast devices wait for no
  reason, and the render still blocks the thread when it finally runs.

---

### [+3] R13. What would you measure to prove a fix worked?

**Say this:** "I measure the same user action before and after, on a production build,
with CPU throttling, and I report numbers. In the lab I use the React Profiler for commit
duration and how many components rendered, and the Chrome Performance panel for long
tasks. For real users I look at Core Web Vitals, mainly INP for responsiveness, at the
75th percentile. I also check anything the change could have made worse, such as bundle
size or memory."

| Problem | Metric | Tool | Good value |
|---|---|---|---|
| Typing or clicking feels slow | INP (Interaction to Next Paint) | `web-vitals`, Chrome DevTools | 200ms or less |
| Too much rendering | Commit duration, components rendered | React DevTools Profiler | Lower than before |
| Main thread blocked | Long tasks | Performance panel | No task over 50ms |
| Page shows content late | LCP (Largest Contentful Paint) | Lighthouse, `web-vitals` | 2.5s or less |
| Layout jumps | CLS (Cumulative Layout Shift) | Lighthouse, `web-vitals` | 0.1 or less |
| Large download | Bundle size | Bundle analyser | Smaller than before |

```tsx
// In code: how long each commit of this subtree took
const profiled = (
  <Profiler id="PlayerList" onRender={(id, phase, actualDuration) => console.log(id, phase, actualDuration)}>
    <PlayerList />
  </Profiler>
);

// Time any piece of code
performance.mark('filter-start');
const rows = filterRows(allRows, query);
performance.mark('filter-end');
performance.measure('filter', 'filter-start', 'filter-end');

// Real-user responsiveness, sent to your analytics
onINP(metric => sendToAnalytics(metric.name, metric.value));
```

**Tricky follow-ups**

- **Why not measure in development?** The dev build is slower and StrictMode renders
  components twice. Use a production or profiling build.
- **Why the 75th percentile and not the average?** An average hides the slow experiences.
  p75 tells you what a typical slower user gets.
- **Lab vs field data.** Lab runs are repeatable and good for comparing before and after.
  Field data shows real devices and networks. A fix is proven when both improve.
- **Fewer re-renders is not the goal.** It is a means. The goal is time the user can
  feel.
- **How do you stop it regressing?** A performance budget in CI, such as a bundle size
  limit or Lighthouse CI thresholds.
- **Change one thing at a time,** or you cannot tell which change helped.

---

### [+1] R14. How do you implement form validation in React?

**Say this:** "For a small form I use controlled inputs with the values in state. I
validate with a pure function that takes the values and returns an errors object, and I
derive the errors during render instead of storing them. I show an error only after the
field has been touched or the form submitted, block the submit while there are errors, and
disable the button while the request is running. For accessibility each error is linked to
its input. The server validates again, because client validation can be bypassed. For
larger forms I use React Hook Form with a schema."

```tsx
// File: SignupForm.tsx
import { useState } from 'react';
import type { FormEvent } from 'react';

type Values = { email: string; password: string; confirm: string };
type Field = keyof Values;
type Errors = Partial<Record<Field, string>>;

const FIELDS: Array<{ name: Field; label: string; type: string }> = [
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
  { name: 'confirm', label: 'Confirm password', type: 'password' },
];

// Pure function: values in, errors out. Easy to unit test.
function validate(values: Values): Errors {
  const errors: Errors = {};
  if (!values.email.trim()) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter a valid email';
  if (values.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (values.confirm !== values.password) errors.confirm = 'Passwords do not match';
  return errors;
}

const fakeSubmit = (values: Values) =>
  new Promise<void>(resolve => {
    setTimeout(() => {
      console.log('submitted', values.email);
      resolve();
    }, 800);
  });

export default function SignupForm({ onSubmit = fakeSubmit }: { onSubmit?: (values: Values) => Promise<void> }) {
  const [values, setValues] = useState<Values>({ email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle');

  const errors = validate(values);                          // derived on every render, not stored in state
  const isValid = Object.keys(errors).length === 0;

  const handleChange = (name: Field, value: string) => setValues(current => ({ ...current, [name]: value }));
  const handleBlur = (name: Field) => setTouched(current => ({ ...current, [name]: true }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();                                 // stop the browser reloading the page
    setTouched({ email: true, password: true, confirm: true });   // reveal every error
    if (!isValid || status === 'submitting') return;
    setStatus('submitting');
    await onSubmit(values);
    setStatus('done');
  };

  if (status === 'done') {
    return <p role="status">Account created for {values.email}</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {FIELDS.map(({ name, label, type }) => {
        const error = touched[name] ? errors[name] : undefined;
        return (
          <p key={name}>
            <label htmlFor={name}>{label}</label>{' '}
            <input
              id={name}
              type={type}
              value={values[name]}
              onChange={event => handleChange(name, event.target.value)}
              onBlur={() => handleBlur(name)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${name}-error` : undefined}
            />
            {error && (
              <span id={`${name}-error`} role="alert" style={{ color: 'crimson' }}>
                {' '}
                {error}
              </span>
            )}
          </p>
        );
      })}
      <button type="submit" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Creating…' : 'Create account'}
      </button>
    </form>
  );
}
```

**Tricky follow-ups**

- **When do you validate?** On blur for a single field, on change once the field has an
  error so it clears as the user fixes it, and on submit for everything.
- **Why not show errors while the user is still typing the first time?** "Invalid email"
  after one letter is noise. Wait for blur or submit.
- **Why derive errors instead of keeping them in state?** They are a pure function of the
  values. Storing them creates a second copy that can go out of sync, for example when the
  password changes and "passwords do not match" should update.
- **Async validation** ("username already taken"). Debounce the check, cancel the previous
  request, and still validate on the server at submit.
- **Server errors.** Map field errors from the response back to the fields, and show a
  general message for everything else.
- **Double submit.** Disable the button and guard inside the handler, as above.
- **Controlled vs uncontrolled.** Controlled inputs keep the value in React state and
  re-render on each keystroke. Uncontrolled inputs keep it in the DOM and are read with a
  ref or `FormData`. Large forms are faster uncontrolled, which is what React Hook Form
  does.
- **Built-in browser validation.** `required`, `type="email"`, `minLength` and `pattern`
  work without JavaScript. `noValidate` turns off the browser's own messages so yours
  show instead.
- **Accessibility.** `aria-invalid` marks the field, `aria-describedby` links the
  message, and on a failed submit you should move focus to the first invalid field.

---

### R15. How does React Hook Form simplify form handling?

**Say this:** "React Hook Form keeps input values in the DOM using refs instead of React
state, so typing does not re-render the whole form. `register` connects an input with its
name, change and blur handlers and validation rules. `handleSubmit` validates first and
calls my function only with valid, typed data. `formState` gives me errors, `isSubmitting`
and `isDirty`. With a schema resolver such as Zod, one schema defines both the validation
and the TypeScript type. Compared with the hand-written version it removes the values
state, the touched state and most of the handlers."

```tsx
type FormValues = { email: string; password: string };

function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ mode: 'onBlur' });

  const onSubmit = async (values: FormValues) => {
    await login(values);                       // runs only when validation passed
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        aria-invalid={errors.email ? true : undefined}
        {...register('email', {
          required: 'Email is required',
          pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
        })}
      />
      {errors.email && <span role="alert">{errors.email.message}</span>}

      <label htmlFor="password">Password</label>
      <input
        id="password"
        type="password"
        {...register('password', {
          required: 'Password is required',
          minLength: { value: 8, message: 'At least 8 characters' },
        })}
      />
      {errors.password && <span role="alert">{errors.password.message}</span>}

      <button type="submit" disabled={isSubmitting}>
        Log in
      </button>
    </form>
  );
}
```

```tsx
// With a schema: one definition for the rules and the type
const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
});
type FormValues = z.infer<typeof schema>;

const form = useForm<FormValues>({ resolver: zodResolver(schema) });
```

| | Hand-written controlled form | React Hook Form |
|---|---|---|
| Where values live | React state | The DOM, read through refs |
| Re-render on each keystroke | The whole form | Usually none |
| Code you write | Values, touched, errors, handlers | `register` and rules |
| Validation | Your own function | Built-in rules or a schema |

**Tricky follow-ups**

- **UI library inputs** (Material UI select, date pickers) are controlled components and
  cannot take `register` directly. Wrap them with `Controller`.
- **`watch` re-renders the whole form** whenever the watched field changes. Use
  `useWatch` in a small child component to limit it.
- **Editing existing data.** `defaultValues` is read once. When the data arrives later
  from an API, call `reset(data)`.
- **Dynamic lists of fields** (add another phone number): `useFieldArray`.
- **Server-side errors.** `setError('email', { message: 'Already registered' })`.
- **Validation timing** is set by `mode`: `onSubmit` (default), `onBlur`, `onChange`.
- **When is it not worth adding?** A form with one or two fields.

---

### [+4] R16. How does Server-Side Rendering work? SSR vs CSR, and how do you optimise a Next.js app?

Asked as: "How does Server-Side Rendering (SSR) work?", "Next.js: SSR vs CSR and
application optimization".

**Say this:** "With client-side rendering the server sends an almost empty HTML file and
a JavaScript bundle. The browser has to download and run the JavaScript, fetch the data
and then build the page, so content appears late and some crawlers see an empty page. With
server-side rendering the server runs the React components for each request, fetches the
data and sends complete HTML, so the user sees content straight away. The browser then
loads the JavaScript and React hydrates the page, which means attaching event handlers to
the HTML that is already there. The trade-off is faster first content and better SEO in
exchange for server cost and more complexity."

How one SSR request flows:

1. The browser requests `/players`.
2. The server fetches the data and renders the components to HTML.
3. The server sends the HTML. The browser paints it: content is visible, not interactive.
4. The browser downloads the JavaScript bundle.
5. React hydrates: it attaches event handlers to the existing HTML. The page is
   interactive.
6. Later navigation happens on the client, without full page reloads.

| | HTML is built | Good for | Cost |
|---|---|---|---|
| CSR | In the browser, after JS loads | Dashboards behind a login | Slow first content, weak SEO |
| SSR | On the server, for every request | Personalised or frequently changing pages | Server work on every request |
| SSG | Once, at build time | Blogs, docs, marketing pages | Rebuild to change content |
| ISR | At build time, then refreshed on a timer | Product pages, listings | Content can be slightly old |

```tsx
// app/players/page.tsx: a Server Component. It runs only on the server and sends no JavaScript of its own.
export default async function PlayersPage() {
  const response = await fetch('https://api.example.com/players', { cache: 'no-store' });   // fetch on every request: SSR
  const players: Player[] = await response.json();
  return <PlayersTable players={players} />;
}

// Use { next: { revalidate: 60 } } instead of { cache: 'no-store' }
// to rebuild the page at most once a minute: ISR.
```

```tsx
'use client';                                   // this file needs state or event handlers, so it also runs in the browser

import { useState } from 'react';

export function LikeButton() {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(value => !value)}>{liked ? 'Liked' : 'Like'}</button>;
}
```

**Optimising a Next.js app**

- Keep components on the server by default, and add `'use client'` only to the small
  parts that need interactivity. Less JavaScript reaches the browser.
- Pick the cheapest rendering mode per route: static where the page is the same for
  everyone, ISR where slightly old content is fine, SSR only where it must be fresh.
- `next/image` resizes, lazy-loads and reserves space for images, which helps LCP and CLS.
- `next/font` self-hosts fonts and avoids layout shift.
- `next/dynamic` loads heavy client components (charts, editors) only when needed.
- Fetch independent data in parallel with `Promise.all`, and stream slow sections with
  `Suspense` or `loading.tsx`.
- Check what is in the bundle with the bundle analyser, and measure Core Web Vitals.

**Tricky follow-ups**

- **Hydration mismatch.** If the first client render produces different HTML from the
  server, React reports an error. Common causes are `Date.now()`, `Math.random()`,
  reading `window` or `localStorage` during render, and locale-dependent formatting. Move
  browser-only values into `useEffect`.
- **`window is not defined`.** The code ran on the server. Guard it, or run it in an
  effect, which only runs in the browser.
- **Does SSR make the page interactive sooner?** No. It makes content visible sooner. The
  page responds only after hydration, so a heavy bundle still hurts.
- **SSR or SSG?** If every user sees the same page and it changes rarely, build it once.
  If it depends on the user or must be current, render per request.
- **Server Components vs SSR.** SSR produces the first HTML for components that still
  hydrate in the browser. Server Components never run in the browser at all, so they add
  nothing to the bundle. Next.js uses both.
- **Streaming.** React 18 can send HTML in pieces and hydrate sections independently, so
  a slow part of the page does not hold back the rest.
- **Authentication with SSR.** The server reads the session from cookies, because
  `localStorage` does not exist there.

More on rendering strategies:
[SPA, MPA, routing and rendering](../notes/16-spa-mpa-routing-and-rendering.md).

---

Next: [React API integration and authentication](03-react-api-and-auth.md)
