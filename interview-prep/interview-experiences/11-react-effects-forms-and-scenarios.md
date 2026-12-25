# React questions from real interview experiences: effects, forms and scenarios

Back to the [index](README.md). Earlier React pages:
[hooks, state and performance](02-react-hooks-state-performance.md),
[API integration and authentication](03-react-api-and-auth.md) and
[more React questions](08-react-more.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- Blocks that start with `// File:` are complete. Paste one into `src/App.tsx` of a
  `react-ts` sandbox and it runs. Several log to the console, so keep it open.
- `js` blocks run as they are with `node` or in the browser console.
- Other blocks are short fragments that show one idea.

| # | Question | Repeats |
|---|---|---|
| R38 | `useEffect` vs `useLayoutEffect` | |
| R39 | How React handles circular dependencies in `useEffect` | |
| R40 | `ReactDOM.render()` vs `createRoot()` in React 18 | |
| R41 | A dashboard where chart updates, notifications and data fetches are independent | |
| R42 | Many users add to cart at once: optimistic updates without a stale UI | |
| R43 | State for a multi-step form with validation and conditional fields | +1 |
| R44 | Debugging a performance bottleneck with DevTools: a dashboard that freezes with thousands of components | +1 |
| R45 | React Server Components vs Client Components | |

---

### R38. What is the difference between `useEffect` and `useLayoutEffect`?

**Say this:** "Both run after React has updated the DOM. The difference is whether the
browser has painted yet. `useLayoutEffect` runs synchronously right after the DOM is
updated and before the browser paints, so I can measure an element and change something,
and the user never sees the in-between state. The cost is that it blocks painting, so
slow code there makes the page feel slow. `useEffect` runs after the paint and does not
block it. I use `useEffect` by default, for data fetching, subscriptions and timers, and
`useLayoutEffect` only when I must read layout or prevent a visible flicker, such as
positioning a tooltip."

| | `useEffect` | `useLayoutEffect` |
|---|---|---|
| Runs | After the browser has painted | After the DOM is updated, before the paint |
| Blocks the paint | No | Yes |
| A state update inside it | The user may briefly see the old frame | Applied before anything is shown |
| Use for | Fetching, subscriptions, timers, logging | Measuring layout, scroll position, avoiding flicker |
| On the server | Does not run | Does not run, and React 18 warns about it |
| Class equivalent | None exactly | `componentDidMount` and `componentDidUpdate` |

```tsx
// File: LayoutEffectDemo.tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// 1. The order in which things run
export function OrderDemo() {
  console.log('1. render');
  useLayoutEffect(() => {
    console.log('2. useLayoutEffect: the DOM is updated, nothing is painted yet');
  });
  useEffect(() => {
    console.log('3. useEffect');
  });
  return <p>Open the console to see the order.</p>;
}

// 2. The real use: measure an element and use the result before the user sees anything
export function MeasuredBox({ text }: { text: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  console.log(`render MeasuredBox, width = ${width}`);

  useLayoutEffect(() => {
    // The DOM already has the box, so it can be measured. The state update re-renders
    // straight away, so the first frame the user sees already shows the width.
    setWidth(Math.round(boxRef.current?.getBoundingClientRect().width ?? 0));
  }, [text]);

  return (
    <div>
      <div ref={boxRef} style={{ display: 'inline-block', padding: 8, border: '1px solid #999' }}>
        {text}
      </div>
      <p>{width === null ? 'Measuring…' : `The box is ${width}px wide`}</p>
    </div>
  );
}

export default function App() {
  const [text, setText] = useState('Short');
  return (
    <main>
      <OrderDemo />
      <MeasuredBox text={text} />
      <button type="button" onClick={() => setText(current => `${current} and longer`)}>
        Make the text longer
      </button>
    </main>
  );
}
```

On load, `MeasuredBox` logs `width = null` and then a second render with the measured
width, and "Measuring…" is never painted. With `useEffect` in its place, the browser
could paint "Measuring…" for one frame first.

**Tricky follow-ups**

- **Why not use `useLayoutEffect` everywhere, to be safe?** It delays the paint. Fetching
  or heavy work there makes every update slower for no benefit.
- **The warning on the server.** Layout effects cannot run during server rendering, so
  React 18 warns. Move the logic to `useEffect`, or render that component on the client
  only.
- **In which order do they run in a tree?** All layout effects of the commit first, child
  before parent, then the browser paints, then all `useEffect`s, child before parent. See
  puzzle 3 in [R31](08-react-more.md).
- **Does `useEffect` always run after the paint?** Usually. React may run it before the
  paint in some cases, for example when the update came from a click, so do not rely on
  the user having seen the previous frame.
- **Where do refs fit?** A ref to a DOM node is set before layout effects run, so
  `ref.current` is ready in both hooks.
- **`useInsertionEffect`.** Runs even earlier, before the DOM is changed. It exists for
  CSS-in-JS libraries to inject styles and is not for application code.

---

### R39. How does React handle circular dependencies in `useEffect`?

**Say this:** "It does not resolve them. That is my job. A circular dependency means the
effect changes something it depends on: it sets state, the component re-renders, a
dependency is different, so the effect runs again, and so on. React only has two
protections. If I set state to the same value, compared with `Object.is`, React skips the
re-render, so loops over primitives often stop by themselves. And if updates keep
nesting, React reports 'Maximum update depth exceeded'. The usual cause is a dependency
that is a new object, array or function on every render. The fixes are to depend on
primitive values, to use the updater form of `setState` so the state is not a dependency,
or, best, to calculate the value during render and delete the effect."

```tsx
// File: EffectLoop.tsx
import { useEffect, useMemo, useRef, useState } from 'react';

const PLAYERS = [
  { name: 'Anu', chips: 500 },
  { name: 'Ravi', chips: 1200 },
  { name: 'Meera', chips: 800 },
];
const SAFETY_LIMIT = 5;          // only for this demo. Without it the broken version would never stop.

// Broken: the effect depends on `filter`, the effect sets state, and the new render creates a new `filter`
function BrokenList({ minChips }: { minChips: number }) {
  const [names, setNames] = useState<string[]>([]);
  const runs = useRef(0);
  const lastMin = useRef(minChips);
  const filter = { minChips };                               // a new object on every render

  useEffect(() => {
    if (lastMin.current !== minChips) {
      lastMin.current = minChips;
      runs.current = 0;                                      // demo only: start counting again for a new value
    }
    if (runs.current >= SAFETY_LIMIT) return;
    runs.current += 1;
    console.log(`broken effect, run ${runs.current}`);
    setNames(PLAYERS.filter(player => player.chips >= filter.minChips).map(player => player.name));   // a new array each time
  }, [filter, minChips]);

  return <p>Broken: {names.join(', ')}</p>;
}

// Fix 1: depend on the primitive value, which changes only when the prop changes
function FixedList({ minChips }: { minChips: number }) {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    console.log('fixed effect');
    setNames(PLAYERS.filter(player => player.chips >= minChips).map(player => player.name));
  }, [minChips]);

  return <p>Fixed: {names.join(', ')}</p>;
}

// Fix 2, the best one here: the list can be calculated, so it needs no effect and no state
function DerivedList({ minChips }: { minChips: number }) {
  const names = useMemo(
    () => PLAYERS.filter(player => player.chips >= minChips).map(player => player.name),
    [minChips],
  );
  return <p>Derived: {names.join(', ')}</p>;
}

export default function App() {
  const [minChips, setMinChips] = useState(600);
  return (
    <main>
      <BrokenList minChips={minChips} />
      <FixedList minChips={minChips} />
      <DerivedList minChips={minChips} />
      <button type="button" onClick={() => setMinChips(value => (value === 600 ? 1000 : 600))}>
        Change the minimum (now {minChips})
      </button>
    </main>
  );
}
```

On load the console shows `broken effect` five times, where the safety limit stops it,
and `fixed effect` once.

| Cause of the loop | Fix |
|---|---|
| A dependency is an object or array created during render | Depend on its primitive fields, or create it inside the effect |
| A dependency is a function created during render | Move the function inside the effect, or wrap it in `useCallback` |
| The effect reads the state it sets (`setCount(count + 1)` with `[count]`) | The updater form, `setCount(c => c + 1)`, and remove the dependency |
| Two effects update each other's state | Keep one source of truth and derive the other value |
| No dependency array, and the effect sets state | Add the array |
| The effect only transforms props or state into other state | Calculate it during render and delete the effect |

```tsx
// Two effects that feed each other: a circular dependency
useEffect(() => setFahrenheit(celsius * 1.8 + 32), [celsius]);
useEffect(() => setCelsius((fahrenheit - 32) / 1.8), [fahrenheit]);

// One source of truth. The other value is derived, so there is nothing to loop.
const [celsius, setCelsius] = useState(20);
const fahrenheit = celsius * 1.8 + 32;
const handleFahrenheitChange = (value: number) => setCelsius((value - 32) / 1.8);
```

**Tricky follow-ups**

- **Why does the two-effect version sometimes work?** When the values convert back
  exactly, the second `setState` receives the same number, React skips the render, and
  the loop ends. With numbers that do not round-trip exactly, it can keep going.
- **What do you actually see when it loops?** With `useEffect` the loop is asynchronous:
  the page stays busy, requests may be sent again and again, and in development React
  logs a "Maximum update depth exceeded" warning. A loop inside `useLayoutEffect`, or
  setting state during render, is synchronous and React throws an error.
- **Is it safe to silence the lint rule and leave a dependency out?** No. The loop stops,
  but the effect now uses stale values. Fix the cause.
- **How do you find which dependency changes?** Log the dependencies, or compare them
  with the previous render in a small debugging hook (see
  [R25](08-react-more.md)).
- **Circular imports between files** are a different problem, solved by moving the shared
  code into a third module.

---

### R40. What is the difference between `ReactDOM.render()` and `createRoot()` in React 18?

**Say this:** "`ReactDOM.render` is the legacy way to start an app, from React 17 and
earlier. `createRoot` is the React 18 API, and it turns on the concurrent renderer. With
`createRoot` I get automatic batching of state updates everywhere, including inside
timeouts and promises, plus transitions, `useDeferredValue` and streaming with Suspense.
In React 18, `ReactDOM.render` still works but logs a warning and runs the app in the
old React 17 mode, so none of those features are available. It was removed in React 19."

```tsx
// React 17 and earlier: the legacy root
import ReactDOM from 'react-dom';
ReactDOM.render(<App />, document.getElementById('root'));

// React 18 and later
import { createRoot } from 'react-dom/client';
const root = createRoot(document.getElementById('root')!);
root.render(<App />);
root.unmount();                                   // replaces ReactDOM.unmountComponentAtNode

// For server-rendered HTML
import { hydrateRoot } from 'react-dom/client';
hydrateRoot(document.getElementById('root')!, <App />);   // replaces ReactDOM.hydrate
```

| | `ReactDOM.render` (legacy root) | `createRoot` (React 18) |
|---|---|---|
| Import | `react-dom` | `react-dom/client` |
| Batching of state updates | Only inside React event handlers | Everywhere: timeouts, promises, native events |
| Transitions, `useDeferredValue` | Not available | Available |
| Suspense on the server with streaming | No | Yes, with `hydrateRoot` |
| StrictMode in development | Double render | Double render, and effects are run, cleaned up and run again on mount |
| Callback after render | Third argument | Removed. Use an effect or a ref callback. |
| Status | Warns in React 18, removed in React 19 | Current |

The batching difference is the easiest one to demonstrate. This component sets two
states inside a timeout:

```tsx
function Counter() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  console.log('render');

  const updateLater = () => {
    setTimeout(() => {
      setA(value => value + 1);
      setB(value => value + 1);
    }, 0);
  };
  return <button onClick={updateLater}>{a + b}</button>;
}
```

| Mounted with | Renders after one click |
|---|---|
| `ReactDOM.render` | 2: one for each `setState` |
| `createRoot` | 1: the two updates are batched |

I ran this with React 18.2 using both APIs, and those are the counts it logged.

**Tricky follow-ups**

- **Does `createRoot` make everything render concurrently?** No. Updates are still
  processed synchronously by default. Concurrent behaviour applies to updates you mark
  with `startTransition` or `useDeferredValue`.
- **After switching, my effects run twice in development.** That is StrictMode in React
  18 checking that effects clean up correctly. It does not happen in production.
- **I need one update to be applied immediately, not batched.** Wrap it in `flushSync`.
- **Why the `!` after `getElementById`?** In TypeScript the result can be `null`. The `!`
  asserts that the element exists. A safer version checks and throws a clear error.
- **How many roots can an app have?** Usually one. A page that mixes React into a
  non-React site, or micro-frontends, can have several.
- **Calling `root.render` again** updates the same tree. It does not remount.

---

### R41. A dashboard where chart updates, notifications and data fetches must happen independently. How do you use Context and custom hooks?

**Say this:** "Independent means two things: an update in one area must not re-render the
others, and a failure in one must not break the others. So I do not build one big
dashboard context. Each concern gets its own hook, and the hook hides where the state
lives. Notifications are shared across the page, so they go in Context, with the list in
one context and the actions in another: a component that only raises a notification then
never re-renders when the list changes. Chart data changes many times a second, so it
does not go in Context at all. It stays in the chart's own hook, or in an external store
with a subscription. Each data card fetches through its own hook with its own loading
and error state, ideally a query library. And each widget sits in its own error
boundary."

| Concern | How often it changes | Where the state lives | Hook |
|---|---|---|---|
| Notifications | Occasionally, needed in many places | Context, split into data and actions | `useNotices()`, `useNoticeActions()` |
| Live chart data | Many times a second | Local to the chart, or an external store | `useLivePoints()` |
| Fetched data | On load and on refetch | Per widget (a query cache in a real app) | `useLoad()` or `useQuery()` |

```tsx
// File: IndependentDashboard.tsx
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

// ---------- Notifications: the list and the actions live in two separate contexts ----------
type Notice = { id: number; text: string };
type NoticeActions = { add: (text: string) => void; dismiss: (id: number) => void };

const NoticesContext = createContext<Notice[]>([]);
const NoticeActionsContext = createContext<NoticeActions | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const nextId = useRef(1);

  // Created once, so components that only use the actions never re-render when the list changes
  const actions = useMemo<NoticeActions>(
    () => ({
      add: text => {
        const id = nextId.current++;
        setNotices(list => [...list, { id, text }]);
      },
      dismiss: id => setNotices(list => list.filter(notice => notice.id !== id)),
    }),
    [],
  );

  return (
    <NoticeActionsContext.Provider value={actions}>
      <NoticesContext.Provider value={notices}>{children}</NoticesContext.Provider>
    </NoticeActionsContext.Provider>
  );
}

const useNotices = () => useContext(NoticesContext);

function useNoticeActions() {
  const actions = useContext(NoticeActionsContext);
  if (!actions) throw new Error('useNoticeActions must be used inside NotificationsProvider');
  return actions;
}

// ---------- Chart: fast-changing data stays inside the chart's own hook, not in context ----------
function useLivePoints(tickMs: number) {
  const [points, setPoints] = useState<number[]>([50]);
  useEffect(() => {
    const timer = setInterval(() => {
      // stands in for a message from a socket
      setPoints(list => [...list.slice(-9), (list[list.length - 1] * 7 + 13) % 100]);
    }, tickMs);
    return () => clearInterval(timer);
  }, [tickMs]);
  return points;
}

// ---------- Data fetch: each card owns its own request state ----------
type Loader = () => Promise<string>;
type Loaded = { status: 'loading' } | { status: 'error'; message: string } | { status: 'success'; value: string };

function useLoad(load: Loader) {
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  useEffect(() => {
    let ignore = false;
    load().then(
      value => {
        if (!ignore) setState({ status: 'success', value });
      },
      (error: unknown) => {
        if (!ignore) setState({ status: 'error', message: error instanceof Error ? error.message : 'Failed to load' });
      },
    );
    return () => {
      ignore = true;
    };
  }, [load]);
  return state;
}

// ---------- The widgets ----------
const Chart = memo(function Chart({ tickMs }: { tickMs: number }) {
  const points = useLivePoints(tickMs);
  console.log('render Chart');
  return <p>Chart: {points.join(' ')}</p>;
});

const StatsCard = memo(function StatsCard({ load }: { load: Loader }) {
  const state = useLoad(load);
  const { add } = useNoticeActions();           // actions only: no re-render when the list of notices changes
  console.log('render StatsCard');
  return (
    <section>
      {state.status === 'loading' && <p role="status">Loading stats…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && <p>{state.value}</p>}
      <button type="button" onClick={() => add('Stats exported')}>
        Export stats
      </button>
    </section>
  );
});

const NotificationList = memo(function NotificationList() {
  const notices = useNotices();
  const { dismiss } = useNoticeActions();
  console.log('render NotificationList');
  return (
    <ul aria-label="Notifications">
      {notices.map(notice => (
        <li key={notice.id}>
          {notice.text}{' '}
          <button type="button" onClick={() => dismiss(notice.id)}>
            Dismiss
          </button>
        </li>
      ))}
    </ul>
  );
});

const loadStats: Loader = () => new Promise(resolve => setTimeout(() => resolve('128 players online'), 500));

export function Dashboard({ load = loadStats, tickMs = 1000 }: { load?: Loader; tickMs?: number }) {
  return (
    <NotificationsProvider>
      <Chart tickMs={tickMs} />
      <StatsCard load={load} />
      <NotificationList />
    </NotificationsProvider>
  );
}

export default function App() {
  return (
    <main>
      <h1>Dashboard</h1>
      <Dashboard />
    </main>
  );
}
```

Watch the console. Every second only `render Chart` is logged. Click "Export stats" and
only `render NotificationList` is logged: the card that raised the notification does not
re-render, and neither does the chart.

**Tricky follow-ups**

- **Why not one `DashboardContext` with everything?** Every chart tick would change the
  context value and re-render every consumer, including the notification list and the
  data cards.
- **Why are the actions in a separate context?** Their object never changes, so
  components that only call `add` are not subscribed to the list. See
  [R8](02-react-hooks-state-performance.md).
- **Several charts need the same live data.** Move it to an external store and subscribe
  per component with `useSyncExternalStore`, so each chart re-renders only for its own
  series. See [system design D3](system-design/02-design-problems.md).
- **What does the custom hook buy you?** The components do not know whether the data
  comes from Context, a store or a socket. You can change that later without touching
  them.
- **One widget throws while rendering.** An error boundary around each widget keeps the
  rest of the dashboard alive. See [R37](08-react-more.md).
- **The widgets need to react to each other** (selecting a date range refetches
  everything). Put that one shared value in the URL or a small context, and let each
  widget read it. They still fetch and fail independently.

---

### R42. Many users add items to the cart at the same time. How do you use React Query or SWR with optimistic updates and avoid a stale UI?

**Say this:** "There are two different problems. The first is my own action: I want the
cart to update at once. That is an optimistic update: in `onMutate` I cancel refetches
that are in flight, save the current cache, and write the new item into it. In `onError`
I roll back, and in `onSettled` I invalidate so the cache matches the server again. The
second problem is other users: they change the stock while I am looking at the page, and
my cache does not know. I only update optimistically what belongs to me, the cart. Stock
belongs to the server, so I show what the server last said, keep it fresh with a short
stale time, refetch on focus, or a push from the server, and I accept that the server can
reject my request, for example with a 409 when the last item has just been sold."

The idea without any library, with two users and one item left:

```js
// A fake server with one item left in stock
const server = { stock: 1 };
async function addToCartApi() {
  await new Promise(resolve => setTimeout(resolve, 10));
  if (server.stock === 0) throw Object.assign(new Error('Out of stock'), { status: 409 });
  server.stock -= 1;
}

// What each user's browser does
async function addToCart(client) {
  const tempId = `temp-${client.name}`;
  client.cart = [...client.cart, { id: tempId, name: 'Chip set' }];     // 1. optimistic: show it at once
  try {
    await addToCartApi();                                               // 2. the server decides
  } catch (error) {
    client.cart = client.cart.filter(item => item.id !== tempId);       // 3. rejected: remove only this item
    client.message = error.message;
  }
  client.stockShown = server.stock;                                     // 4. always re-read what the server owns
}

const anu = { name: 'Anu', cart: [], message: '', stockShown: 1 };
const ravi = { name: 'Ravi', cart: [], message: '', stockShown: 1 };

Promise.all([addToCart(anu), addToCart(ravi)]).then(() => {
  console.log(anu.cart.length, ravi.cart.length, ravi.message, anu.stockShown, ravi.stockShown);
});
// 1 0 Out of stock 0 0
```

Both saw the item in their cart immediately. The server accepted Anu's request, rejected
Ravi's, and Ravi's screen was corrected.

With TanStack Query:

```tsx
function useAddToCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (item: CartItem) => api.addToCart(item),

    onMutate: async item => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });          // a refetch must not overwrite the optimistic item
      const previousCart = queryClient.getQueryData<CartItem[]>(['cart']);
      queryClient.setQueryData<CartItem[]>(['cart'], (cart = []) => [...cart, item]);
      return { previousCart };                                          // handed to onError
    },

    onError: (error, _item, context) => {
      queryClient.setQueryData(['cart'], context?.previousCart);       // roll back
      showToast(isOutOfStock(error) ? 'Sorry, that item has just sold out.' : 'Could not add the item.');
    },

    onSettled: (_data, _error, item) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });            // replace the guess with the server's truth
      queryClient.invalidateQueries({ queryKey: ['product', item.productId] });   // stock may have changed
    },
  });
}

// Stock is shared with other users, so keep it fresh instead of guessing
const product = useQuery({
  queryKey: ['product', productId],
  queryFn: () => api.getProduct(productId),
  staleTime: 10_000,
  refetchOnWindowFocus: true,
});
```

With SWR the same thing is one call:

```tsx
const { data: cart, mutate } = useSWR('/api/cart', fetcher);

const addToCart = (item: CartItem) =>
  mutate(api.addToCart(item), {
    optimisticData: [...(cart ?? []), item],     // shown immediately
    rollbackOnError: true,                       // restored if the request fails
    revalidate: true,                            // refetched afterwards
  });
```

The library snippets follow the TanStack Query and SWR documentation and were not run
here.

| What can go stale | How it is kept right |
|---|---|
| My cart after my own action | Optimistic update, then invalidate when the request settles |
| Stock and price, changed by other users | Short stale time, refetch on focus, polling or a server push |
| My cart, changed on my other device | Refetch on focus, or a push. See [system design D4](system-design/02-design-problems.md). |
| An optimistic item the server rejected | Roll back, tell the user, refetch the product |
| Two quick clicks on "Add" | Disable while pending, or send a quantity instead of two requests |

**Tricky follow-ups**

- **Why `cancelQueries` before the optimistic write?** A refetch already in flight could
  return the old cart and overwrite the optimistic item.
- **Should the stock number be decreased optimistically too?** No. Other users change it
  as well, so my guess would often be wrong. Show the server's value and refresh it.
- **Who decides the truth when two users want the last item?** The server, inside a
  transaction. The client can only react to the answer.
- **The user adds three items quickly and the second fails.** Restoring a snapshot of the
  whole cart would also remove the third. Remove only the failed item, or refetch after
  everything settles.
- **Optimistic or pessimistic at checkout?** Pessimistic. For payment and final stock
  confirmation, wait for the server. See the comparison in
  [A8](03-react-api-and-auth.md).
- **The cart for a user who is not logged in.** Keep it in local storage and merge it
  with the server cart at login.

A complete tested optimistic update is in [C8](04-coding-questions.md).

---

### [+1] R43. How would you manage state in a complex form with multiple steps, validation and conditional fields?

**Say this:** "I keep one state object for the whole form, owned above the steps, so
moving between steps never loses data. The steps are only views of that object. The
current step is separate state, and for a long form I put it in the URL so Back and
refresh work. Validation is per step: Next validates only the fields of the current step,
and the final submit validates everything again. Conditional fields are derived from the
values: a field that is not shown is not validated and is left out of what I send. With
several kinds of update I use a reducer, or React Hook Form with one schema per step for
a large form. The draft can be saved to session storage, and the server validates again."

| Decision | Choice | Why |
|---|---|---|
| Where the values live | One object above all steps | A step can unmount without losing its data |
| Current step | Separate state, or the URL | Back button, refresh and deep links |
| When to validate | The current step on Next, everything on submit | Errors appear where the user is |
| Conditional fields | Shown, validated and sent only when their condition holds | No hidden field can block the form |
| Update logic | A reducer, or a form library | All transitions in one place and testable |
| Leaving the page by accident | Save the draft, warn before unload | The user does not lose ten minutes of typing |

```tsx
// File: MultiStepForm.tsx
import { useReducer } from 'react';
import type { FormEvent } from 'react';

type Values = { email: string; playerType: 'casual' | 'pro'; rankingId: string; acceptTerms: boolean };
type Errors = Partial<Record<keyof Values, string>>;
type State = { step: number; values: Values; errors: Errors; status: 'editing' | 'submitting' | 'done' };
type Action =
  | { type: 'changed'; patch: Partial<Values> }
  | { type: 'failed'; errors: Errors }
  | { type: 'moved'; step: number }
  | { type: 'submitting' }
  | { type: 'done' };

const STEPS = ['Account', 'Player type', 'Review'];

const initialState: State = {
  step: 0,
  values: { email: '', playerType: 'casual', rankingId: '', acceptTerms: false },
  errors: {},
  status: 'editing',
};

// One set of rules per step. A field that is not shown is not validated.
export function validateStep(step: number, values: Values): Errors {
  const errors: Errors = {};
  if (step === 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter a valid email';
  if (step === 1 && values.playerType === 'pro' && !/^\d{6}$/.test(values.rankingId)) {
    errors.rankingId = 'Ranking ID must be 6 digits';
  }
  if (step === 2 && !values.acceptTerms) errors.acceptTerms = 'You must accept the terms';
  return errors;
}

// What is sent to the server. A conditional field that is hidden is left out.
export function toPayload(values: Values) {
  return values.playerType === 'pro'
    ? { email: values.email, playerType: values.playerType, rankingId: values.rankingId }
    : { email: values.email, playerType: values.playerType };
}
type Payload = ReturnType<typeof toPayload>;

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'changed':
      return { ...state, values: { ...state.values, ...action.patch }, errors: {} };
    case 'failed':
      return { ...state, errors: action.errors };
    case 'moved':
      return { ...state, step: action.step, errors: {} };
    case 'submitting':
      return { ...state, status: 'submitting' };
    case 'done':
      return { ...state, status: 'done' };
  }
}

const fakeSubmit = (payload: Payload) =>
  new Promise<void>(resolve => {
    setTimeout(() => {
      console.log('submitted', payload);
      resolve();
    }, 800);
  });

export default function SignupWizard({ onSubmit = fakeSubmit }: { onSubmit?: (payload: Payload) => Promise<void> }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { step, values, errors, status } = state;
  const isLastStep = step === STEPS.length - 1;

  // The Next button, the final button and the Enter key all end up here
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status !== 'editing') return;
    const stepErrors = validateStep(step, values);
    if (Object.keys(stepErrors).length > 0) return dispatch({ type: 'failed', errors: stepErrors });
    if (!isLastStep) return dispatch({ type: 'moved', step: step + 1 });
    dispatch({ type: 'submitting' });
    await onSubmit(toPayload(values));
    dispatch({ type: 'done' });
  };

  if (status === 'done') return <p role="status">Account created for {values.email}</p>;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p>
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>

      {step === 0 && (
        <p>
          <label htmlFor="email">Email</label>{' '}
          <input
            id="email"
            type="email"
            value={values.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            onChange={event => dispatch({ type: 'changed', patch: { email: event.target.value } })}
          />
          {errors.email && (
            <span id="email-error" role="alert">
              {' '}
              {errors.email}
            </span>
          )}
        </p>
      )}

      {step === 1 && (
        <>
          <fieldset>
            <legend>Player type</legend>
            {(['casual', 'pro'] as const).map(type => (
              <label key={type}>
                <input
                  type="radio"
                  name="playerType"
                  checked={values.playerType === type}
                  onChange={() => dispatch({ type: 'changed', patch: { playerType: type } })}
                />{' '}
                {type}{' '}
              </label>
            ))}
          </fieldset>
          {/* A conditional field: it exists only for professional players */}
          {values.playerType === 'pro' && (
            <p>
              <label htmlFor="rankingId">Ranking ID</label>{' '}
              <input
                id="rankingId"
                inputMode="numeric"
                value={values.rankingId}
                aria-invalid={errors.rankingId ? true : undefined}
                aria-describedby={errors.rankingId ? 'ranking-error' : undefined}
                onChange={event => dispatch({ type: 'changed', patch: { rankingId: event.target.value } })}
              />
              {errors.rankingId && (
                <span id="ranking-error" role="alert">
                  {' '}
                  {errors.rankingId}
                </span>
              )}
            </p>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <ul>
            <li>Email: {values.email}</li>
            <li>Player type: {values.playerType}</li>
            {values.playerType === 'pro' && <li>Ranking ID: {values.rankingId}</li>}
          </ul>
          <label>
            <input
              type="checkbox"
              checked={values.acceptTerms}
              onChange={event => dispatch({ type: 'changed', patch: { acceptTerms: event.target.checked } })}
            />{' '}
            I accept the terms
          </label>
          {errors.acceptTerms && <span role="alert"> {errors.acceptTerms}</span>}
        </>
      )}

      <p>
        {step > 0 && (
          <button type="button" onClick={() => dispatch({ type: 'moved', step: step - 1 })}>
            Back
          </button>
        )}{' '}
        <button type="submit" disabled={status === 'submitting'}>
          {isLastStep ? (status === 'submitting' ? 'Creating…' : 'Create account') : 'Next'}
        </button>
      </p>
    </form>
  );
}
```

**Tricky follow-ups**

- **The user picks "pro", enters an id, then switches back to "casual".** Here the id
  stays in state, so switching again restores it, but it is not validated and not sent.
  The alternative is to clear it when the field is hidden. Say which you chose and why.
- **Why validate again on the final submit?** A value on an earlier step can become
  invalid because of a later choice, and the user may have arrived at the last step
  through a link.
- **Server-side errors.** Map each error to its field, jump to the first step that has
  one, and focus that field.
- **Refresh or Back in the browser.** Save the draft to `sessionStorage` on change, and
  keep the step in the URL. Never put the values themselves in the URL.
- **With React Hook Form.** One `useForm` for the whole wizard, a schema per step, and
  `trigger(fieldsOfThisStep)` on Next. Use `shouldUnregister` to drop hidden conditional
  fields. See [R15](02-react-hooks-state-performance.md).
- **Fields that depend on an API** (a city list for the chosen country). Fetch when the
  parent value changes, and clear the child value if it is no longer in the list.
- **Accessibility.** Move focus to the heading of the new step, announce the step number,
  link errors with `aria-describedby`, and group radios in a `fieldset` with a `legend`.
- **Double submit.** The button is disabled and the handler returns early while a
  submission is running.

A single-step form with validation is in
[R14](02-react-hooks-state-performance.md), and `useReducer` in
[R23](08-react-more.md).

---

### [+1] R44. How do you debug a performance bottleneck in a React app with DevTools? (A dashboard freezes while rendering thousands of components)

Asked as: "How would you debug a performance bottleneck in a React app using DevTools?",
"Your dashboard freezes while rendering thousands of components. How would you identify
and fix the bottleneck?"

**Say this:** "I measure before I change anything, and I use two tools in order. The
browser's Performance panel tells me what kind of problem it is: is the time in
JavaScript, in layout and style, or in painting? If it is JavaScript inside React, the
React DevTools Profiler tells me which components rendered, how long each took, and why
it rendered. Then the cause is nearly always one of three: too many components re-render
when nothing about them changed, one render does an expensive calculation, or there are
simply too many elements on the page. Each has its own fix: memoise or move state, cache
the calculation, or virtualise. I fix the largest one and record again to prove it."

**The workflow**

1. Reproduce it on a production or profiling build. The development build is much
   slower and StrictMode renders twice, so it exaggerates.
2. Performance panel: turn on 4x CPU throttling, record the slow interaction, stop.
3. Read the summary: Scripting, Rendering (style and layout) or Painting. Find the long
   tasks, and use "Bottom-up" to see which functions took the time.
4. If the time is inside React, open the React DevTools Profiler. In its settings, turn
   on "Record why each component rendered". Record the same interaction.
5. Read the flame chart: wide bars are slow components, grey ones did not render. The
   "Ranked" view sorts components by render time.
6. Click a component to see why it rendered: props changed, state changed, context
   changed, or the parent rendered.
7. Apply the matching fix from the table, record again, and compare commit durations.

| What the tools show | Cause | Fix |
|---|---|---|
| Thousands of components render on every keystroke, each one fast | A parent's state change re-renders the whole list | Move the state down, or `React.memo` with stable props |
| "Props changed" on a memoised component, but the data is the same | A new object, array or function is created on each render | `useMemo`, `useCallback`, or move it outside the component |
| "Context changed" on many components | One large context value | Split the context, memoise the value, or use a store with selectors |
| One component with a very wide bar | An expensive calculation during render | `useMemo`, or do the work once outside render |
| Rendering is fast, but "Rendering" and "Painting" are large in the browser panel | Too many DOM nodes, or layout recalculated repeatedly | Virtualise the list, and avoid reading layout in loops |
| A long task before React even starts | Parsing or transforming a large response | Do it in chunks or in a Web Worker (see [J27](06-javascript-more.md)) |

A small dashboard where you can watch the numbers change:

```tsx
// File: ProfilerDemo.tsx
import { memo, Profiler, useState } from 'react';
import type { ProfilerOnRenderCallback } from 'react';

const CARDS = Array.from({ length: 2000 }, (_, index) => ({ id: index + 1, label: `Widget ${index + 1}` }));
let cardRenders = 0;                    // demo only: counts how many cards rendered in each commit

function Card({ label }: { label: string }) {
  cardRenders++;
  return <li>{label}</li>;
}
const MemoCard = memo(Card);

// React calls this after every commit inside the <Profiler>
const logCommit: ProfilerOnRenderCallback = (id, phase, actualDuration) => {
  console.log(`${id} ${phase}: ${cardRenders} cards rendered in ${actualDuration.toFixed(1)}ms`);
  cardRenders = 0;
};

export default function Dashboard() {
  const [note, setNote] = useState('');
  const [memoised, setMemoised] = useState(false);
  const CardComponent = memoised ? MemoCard : Card;

  return (
    <main>
      <label>
        <input type="checkbox" checked={memoised} onChange={event => setMemoised(event.target.checked)} /> Memoise the
        cards
      </label>
      <p>
        <label htmlFor="note">Note</label>{' '}
        <input id="note" value={note} onChange={event => setNote(event.target.value)} />
      </p>
      <Profiler id="cards" onRender={logCommit}>
        <ul>
          {CARDS.map(card => (
            <CardComponent key={card.id} label={card.label} />
          ))}
        </ul>
      </Profiler>
    </main>
  );
}
```

Type in the Note box. Without the checkbox, every keystroke logs `2000 cards rendered`,
although typing has nothing to do with the cards. Tick the checkbox and type again: `0
cards rendered`, and the time drops. In a sandbox with StrictMode in development the
counts are doubled.

**Tricky follow-ups**

- **Why not profile the development build?** It runs extra checks and is several times
  slower, so you may optimise something that is not a problem in production.
- **The Profiler shows fast renders, but the page still freezes.** The time is outside
  React: layout, paint, a huge `JSON.parse`, or a third-party script. The browser's
  Performance panel shows it.
- **What is a "commit"?** One batch of changes that React applied to the DOM. The
  Profiler lists them, with the duration of each.
- **Why is CPU throttling needed?** Your laptop is several times faster than a typical
  phone. Without throttling the problem may not appear at all.
- **Does `<Profiler>` work in production?** Not in the normal production build. It needs
  the development build or a special profiling build.
- **Which fix first?** The one the measurement points at. Adding `memo` everywhere
  without measuring adds comparisons and can make nothing faster.
- **How do you keep it fixed?** Track INP for that screen from real users, and add a
  performance budget to the pipeline.

Related: the causes of re-renders in [R25](08-react-more.md), virtualising in
[R11](02-react-hooks-state-performance.md), what to measure in
[R13](02-react-hooks-state-performance.md), and performance at scale in
[system design D9](system-design/03-architecture-questions.md).

---

### R45. React Server Components vs Client Components: when would you use each?

**Say this:** "A Server Component runs only on the server, at build time or for each
request. Its code never goes to the browser, so it adds nothing to the bundle, and it can
read a database or call an internal API directly with `await`. But it cannot have state,
effects, event handlers or browser APIs, because it never runs in the browser. A Client
Component is the React component we have always written. It is marked with `'use
client'`, it can use hooks and handle events, and it is still rendered to HTML on the
server first and then hydrated. In the Next.js App Router everything is a Server
Component by default. So I fetch data and render static content in Server Components,
and put `'use client'` only on the small interactive parts, such as a button, a form or a
carousel. The page ships less JavaScript and avoids fetch waterfalls in the browser."

| | Server Component | Client Component |
|---|---|---|
| Where it runs | Only on the server | On the server for the first HTML, then in the browser |
| How it is marked | Nothing. It is the default. | `'use client'` at the top of the file |
| JavaScript sent to the browser | None | Yes |
| State, effects, event handlers | No | Yes |
| Browser APIs (`window`, `localStorage`) | No | Yes, in effects and handlers |
| Reading data | `await` directly: database, file system, internal APIs, secrets | Through an API, usually with a query library |
| Use for | Pages, layouts, data fetching, static content, large dependencies | Anything interactive |

```tsx
// app/players/page.tsx: a Server Component. It can be async and await its data.
import { LikeButton } from './LikeButton';

export default async function PlayersPage() {
  const players = await db.players.findMany();          // runs on the server: no API route, no loading state in the browser
  return (
    <ul>
      {players.map(player => (
        <li key={player.id}>
          {player.name} <LikeButton playerId={player.id} />
        </li>
      ))}
    </ul>
  );
}
```

```tsx
// app/players/LikeButton.tsx: a Client Component. Only this file's code is sent to the browser.
'use client';

import { useState } from 'react';

export function LikeButton({ playerId }: { playerId: number }) {
  const [liked, setLiked] = useState(false);
  return (
    <button type="button" aria-pressed={liked} onClick={() => setLiked(value => !value)}>
      {liked ? 'Liked' : 'Like'} player {playerId}
    </button>
  );
}
```

These follow the Next.js documentation and were not run here.

**The rules that catch people out**

| Rule | Why |
|---|---|
| A Server Component can import and render a Client Component | The server leaves a placeholder that the browser fills in |
| A Client Component cannot import a Server Component | Its imports become browser code. Pass the Server Component in as `children` instead. |
| Props from server to client must be serialisable | They travel over the network: no functions or class instances |
| `'use client'` marks a boundary | Everything that file imports becomes part of the browser bundle too |
| Hooks and context are not available in Server Components | There is no state and no re-render on the server |
| A library that uses hooks needs a client wrapper | Re-export it from a file that starts with `'use client'` |

**Tricky follow-ups**

- **Is a Client Component rendered only in the browser?** No. It is also rendered on the
  server for the first HTML, and then hydrated. "Client" means it also runs in the
  browser.
- **Server Components vs SSR.** SSR turns components into HTML for the first load, and
  the same components then run again in the browser. Server Components never run in the
  browser at all. A framework uses both together.
- **Where should `'use client'` go?** As far down the tree as possible. Putting it on a
  layout turns everything below it into browser code.
- **How does a Client Component change data on the server?** With a Server Action, an
  async function marked `'use server'`, or an ordinary API call.
- **A slow query in a Server Component delays the whole page.** Wrap that part in
  `Suspense`. The rest of the page is streamed first.
- **Can a secret leak into the bundle?** Not from a Server Component. The risk is a
  shared module being imported by a Client Component. The `server-only` package turns
  that into a build error.
- **Do I need Server Components?** No. They need a framework such as Next.js. A
  client-rendered React app works as before.

Related: SSR and Next.js in [R16](02-react-hooks-state-performance.md), and hydration
mismatches in [R34](08-react-more.md).

---

Next: [System design](system-design/README.md)
