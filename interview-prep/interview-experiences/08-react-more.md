# More React questions from real interview experiences

Back to the [index](README.md). Earlier React pages:
[hooks, state and performance](02-react-hooks-state-performance.md) and
[API integration and authentication](03-react-api-and-auth.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- Blocks that start with `// File:` are complete. Paste one into `src/App.tsx` of a
  `react-ts` sandbox and it runs. Several log to the console, so keep it open.
- Other blocks are short fragments that show one idea.

| # | Question | Repeats |
|---|---|---|
| R17 | Virtual DOM vs real DOM, reconciliation, diffing and Fiber | +7 |
| R18 | How rendering works: phases, batching, concurrent rendering | +2 |
| R19 | Why keys are important in lists | |
| R20 | Custom hooks: what they are, and write one | +2 |
| R21 | Stateful vs stateless components | |
| R22 | How to create and use Context | +1 |
| R23 | Handling complex state logic (`useReducer`) | +1 |
| R24 | Controlled vs uncontrolled components | +1 |
| R25 | Avoiding and finding unnecessary re-renders | +8 |
| R26 | Lazy loading and code splitting | +1 |
| R27 | Optimising images | +1 |
| R28 | Reusable components and avoiding duplication | +2 |
| R29 | New features in React 19 | |
| R30 | Which hooks have you used? | +1 |
| R31 | Output-based React questions | +1 |
| R32 | The value inside an interval callback is always the old one | +1 |
| R33 | Memory climbs every time a modal is opened and closed | +2 |
| R34 | A hydration mismatch that appears only in production | |
| R35 | A streaming response re-renders the chat on every token | |
| R36 | A virtualised list where keyboard focus and screen readers break | |
| R37 | One widget's API fails on a dashboard of four | |

R32 to R37 are scenario questions. They test whether you have debugged the problem after
it reached production, not whether you remember an API.

---

### [+7] R17. Virtual DOM vs real DOM. How do reconciliation, diffing and Fiber work?

Asked as: "What is the Virtual DOM, and how does React use it?", "difference between the
Virtual DOM and Real DOM", "how does reconciliation work?", "React Fiber and the DOM
diffing algorithm", "internal working principles of the virtual DOM, and when does it
become a bottleneck?"

**Say this:** "The real DOM is the browser's own tree of the page. Changing it can cause
layout and paint, which is slow. The virtual DOM is a tree of plain JavaScript objects
that describes what the UI should look like. When state changes, React calls my
components again to get a new tree, compares it with the previous one, and applies only
the differences to the real DOM. That comparison is called reconciliation. To keep it
fast, the diff follows two rules: an element of a different type is replaced with its
whole subtree, and children in a list are matched by `key`. Fiber is the engine that does
this work. Each component instance is a fiber, a small unit of work, so React can pause,
prioritise and resume rendering instead of blocking the page until it finishes."

| | Real DOM | Virtual DOM |
|---|---|---|
| What it is | The browser's tree of nodes | Plain JavaScript objects describing the UI |
| Cost of a change | Can trigger layout and paint | Cheap: creating objects |
| Who updates it | Browser APIs | React, on every render |
| Reaches the screen | Directly | Only through the diff, in the commit phase |

```tsx
const element = <h1 className="title">Hello</h1>;
// JSX is turned into a plain object, roughly:
const sameThing = { type: 'h1', props: { className: 'title', children: 'Hello' } };
```

The diffing rules in practice:

```tsx
// Same type in the same position: React keeps the DOM node and the component state, and updates the props
{isEditing ? <Field mode="edit" /> : <Field mode="view" />}

// Different type: React removes the old subtree, state included, and builds a new one
{isEditing ? <EditForm /> : <ReadOnlyView />}

// A different key also means "a different element", so the state starts again
<Profile key={userId} userId={userId} />
```

**Tricky follow-ups**

- **Is the virtual DOM faster than the real DOM?** No. It is extra work on top of the DOM
  update. Its value is that I describe the UI and React works out a reasonably small set
  of changes. Hand-written DOM updates can be faster, and Svelte and Solid skip the
  virtual DOM entirely.
- **When does it become a bottleneck?** When rendering and diffing are themselves
  expensive: a very large tree that re-renders often, such as a big table on every
  keystroke, or very frequent updates such as dragging or a streaming response. The fixes
  are to render fewer components (memoise, keep state lower), render fewer elements
  (virtualise), or lower the priority (transitions).
- **Does a re-render always change the DOM?** No. A re-render means React called the
  component. The DOM is touched only where the output is different.
- **Why is the diff O(n)?** Comparing two arbitrary trees exactly is far more expensive.
  The two rules above make one pass enough.
- **What did Fiber change?** Before React 16, rendering was one uninterruptible pass.
  Fiber split it into units, which made time slicing, priorities, Suspense and
  concurrent rendering possible.
- **Render phase vs commit phase.** The render phase calculates changes and can be
  paused or repeated. The commit phase applies them to the DOM in one go.

---

### [+2] R18. How does rendering work in React? Batching and concurrent rendering

Asked as: "How does rendering work in React?", "React rendering & reconciliation",
"batching, concurrent rendering", "how modern frameworks handle concurrency and
scheduling".

**Say this:** "Rendering means React calling my component functions to find out what the
UI should be. It has three steps. A trigger: the first mount, or a state update. The
render phase: React calls the component and its children and compares the result with
last time. The commit phase: React applies the changes to the DOM, runs layout effects,
the browser paints, and then `useEffect` runs. A component re-renders when its own state
changes, when its parent re-renders, or when a context it reads changes. Several state
updates in one event are batched into a single render. With concurrent rendering, updates
I mark as transitions are low priority and can be interrupted by urgent ones such as
typing."

| Step | What happens | Notes |
|---|---|---|
| Trigger | `setState`, a parent render, or a context change | Setting the same value is skipped |
| Render | Components are called, the new tree is compared with the old | Must be pure. Can be paused, repeated or thrown away. |
| Commit | DOM updated, refs set, `useLayoutEffect` runs | Cannot be interrupted |
| Paint | The browser draws the frame | |
| Effects | `useEffect` runs | After paint, so it does not block the screen |

```tsx
function handleClick() {
  setCount(c => c + 1);
  setFlag(f => !f);
  setText('done');
  // One render for all three, not three renders: the updates are batched
}

// Concurrent rendering: mark a slow update as non-urgent
const [isPending, startTransition] = useTransition();
function handleSearch(text: string) {
  setInput(text);                              // urgent: the input must respond immediately
  startTransition(() => setResults(filter(text)));   // can wait, and is dropped if the user types again
}
```

**Tricky follow-ups**

- **Does a child re-render when its props did not change?** Yes, by default. A parent
  render re-renders every child. `React.memo` lets a child skip when its props are equal.
- **"Props changed" is not a trigger.** Props only change because the parent rendered.
- **Batching before and after React 18.** Before, only updates inside React event
  handlers were batched. Since React 18 with `createRoot`, updates in timeouts, promises
  and native handlers are batched too. `flushSync` forces an immediate render.
- **Why must render be pure?** React may call a component more than once, for example in
  StrictMode or when a concurrent render is restarted. Side effects belong in handlers
  and effects.
- **Is concurrent rendering multithreading?** No. It is still one thread. React works in
  small units and yields to the browser between them, and it can abandon a low-priority
  render when something urgent arrives.
- **`useLayoutEffect` vs `useEffect`.** `useLayoutEffect` runs before paint, for
  measuring layout. `useEffect` runs after paint.

Runnable puzzles on batching and effect order are in R31.

---

### R19. Why are keys important in lists?

**Say this:** "A key tells React which item is which between renders. Without a stable
key React matches list items by position. If I delete or reorder items, the state and DOM
of one row end up attached to another row. With a stable, unique id as the key, React
moves the right elements and keeps the right state. Keys must be unique among siblings
and must not change between renders."

```tsx
// File: KeyDemo.tsx
import { useState } from 'react';

type Player = { id: number; name: string };

const INITIAL_PLAYERS: Player[] = [
  { id: 1, name: 'Anu' },
  { id: 2, name: 'Ravi' },
  { id: 3, name: 'Meera' },
];

function PlayerRows({ players, useIndexKey }: { players: Player[]; useIndexKey: boolean }) {
  return (
    <ul>
      {players.map((player, index) => (
        <li key={useIndexKey ? index : player.id}>
          {player.name} <input aria-label={`Note for ${player.name}`} placeholder="type a note" />
        </li>
      ))}
    </ul>
  );
}

export default function KeyDemo() {
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  return (
    <main>
      <p>Type a note next to Anu in both lists, then remove the first player.</p>
      <button type="button" onClick={() => setPlayers(list => list.slice(1))}>
        Remove first player
      </button>
      <h2>key = index (wrong)</h2>
      <PlayerRows players={players} useIndexKey />
      <h2>key = id (right)</h2>
      <PlayerRows players={players} useIndexKey={false} />
    </main>
  );
}
```

After removing Anu, the first list shows Anu's note next to Ravi. With index keys React
saw "the row with key 0 is still here, only its name changed" and kept its input. The
second list removes the right row.

**Tricky follow-ups**

- **When is an index key acceptable?** For a static list that is never reordered,
  filtered, inserted into or deleted from, and whose rows hold no state.
- **`key={Math.random()}`** gives every row a new key on every render, so every row is
  destroyed and rebuilt. State and focus are lost and it is slow.
- **Using a key on purpose to reset state.** `<Form key={userId} />` gives a fresh form
  when the user changes.
- **Can the component read its key?** No. `key` is not passed as a prop.
- **Keys only need to be unique among siblings**, not across the whole page.
- **No id in the data?** Create one when the item is created or loaded, not during
  render.

---

### [+2] R20. What are custom hooks, and when would you create one? Write one from scratch

**Say this:** "A custom hook is a function whose name starts with `use` and that calls
other hooks. It lets me take stateful logic out of a component and reuse it: the state,
the effects and the cleanup, without any UI. I create one when two components need the
same logic, or when one component's logic is complicated enough to deserve a name. Custom
hooks share logic, not state: every component that calls the hook gets its own copy."

```tsx
// File: CustomHooks.tsx
import { useCallback, useEffect, useState } from 'react';

// 1. The smallest useful hook: a piece of state and the function that changes it
export function useToggle(initial = false) {
  const [on, setOn] = useState(initial);
  const toggle = useCallback(() => setOn(value => !value), []);
  return [on, toggle] as const;                  // `as const` makes it a tuple, so each position keeps its type
}

// 2. A value that updates only after it has stopped changing for `delay` ms
export function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);            // the value changed again: cancel the pending update
  }, [value, delay]);
  return debounced;
}

// 3. State that survives a page refresh
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initialValue : (JSON.parse(saved) as T);
    } catch {
      return initialValue;                       // storage blocked, or the saved text is not valid JSON
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage is full or blocked: keep working with the value in memory
    }
  }, [key, value]);

  return [value, setValue] as const;
}

export default function App() {
  const [isOpen, toggleOpen] = useToggle();
  const [name, setName] = useLocalStorage('player-name', '');
  const debouncedName = useDebouncedValue(name, 500);

  return (
    <main>
      <button type="button" aria-expanded={isOpen} onClick={toggleOpen}>
        {isOpen ? 'Hide' : 'Show'} details
      </button>
      {isOpen && <p>Details are visible.</p>}
      <p>
        <label htmlFor="name">Name (kept after a refresh)</label>{' '}
        <input id="name" value={name} onChange={event => setName(event.target.value)} />
      </p>
      <p>Typed: {name}</p>
      <p>Debounced: {debouncedName}</p>
    </main>
  );
}
```

A data-fetching hook used by two components is in [C17](10-coding-more.md).

**Tricky follow-ups**

- **Why must the name start with `use`?** It tells React's lint rules that the rules of
  hooks apply inside, and it tells readers the function may hold state.
- **Do two components using the same hook share state?** No. Each call has its own state.
  To share state, lift it up, or use context or a store.
- **Custom hook vs utility function.** If it calls no hooks, it is a plain function and
  should not be named `use...`.
- **Custom hook vs higher-order component vs render props.** All three reuse logic. Hooks
  do it without wrapping the component tree, so they replaced most HOCs and render props.
- **What should a hook return?** A tuple like `useState` when there are two values, an
  object when there are more, so callers can pick by name.
- **Rules of hooks still apply.** Call hooks at the top level, never inside conditions or
  loops, and only from components or other hooks.
- **Testing.** Render a small test component that uses the hook, or use `renderHook`
  from React Testing Library.

---

### R21. Stateful vs stateless components

**Say this:** "A stateful component owns state, with `useState` or `useReducer`, and
decides how it changes. A stateless component only receives props and returns UI, so for
the same props it always renders the same thing. I keep most components stateless,
because they are easy to reuse and test, and I put state in a few components that own
it. The older names for the same split are container and presentational components."

```tsx
// Stateless: everything comes from props
function PlayerCard({ player, onRemove }: { player: Player; onRemove: (id: number) => void }) {
  return (
    <li>
      {player.name} <button onClick={() => onRemove(player.id)}>Remove</button>
    </li>
  );
}

// Stateful: owns the data and decides how it changes
function PlayerList() {
  const [players, setPlayers] = useState<Player[]>(INITIAL_PLAYERS);
  const remove = (id: number) => setPlayers(list => list.filter(player => player.id !== id));
  return (
    <ul>
      {players.map(player => (
        <PlayerCard key={player.id} player={player} onRemove={remove} />
      ))}
    </ul>
  );
}
```

**Tricky follow-ups**

- **Is "stateless" the same as "function component"?** Not any more. Before hooks, only
  classes could have state. Now function components can be either.
- **Is a stateless component faster?** Not by itself. It still re-renders with its
  parent, unless wrapped in `React.memo`.
- **Where should state live?** In the lowest component that contains every component
  using it. Lift it up only when a sibling needs it.
- **Does a component that uses context count as stateless?** It holds no state of its
  own, but its output no longer depends on props alone, which makes it harder to reuse.

---

### [+1] R22. How do you create and use Context in React?

**Say this:** "Three steps. Create it with `createContext`. Provide it: wrap part of the
tree in the provider and pass a `value`, usually state from an ordinary component.
Consume it: any component below calls `useContext`, which I wrap in a small custom hook
that also checks the provider exists. I use it for values many components need and that
change rarely, such as theme, language and the logged-in user."

```tsx
// File: ThemeContext.tsx
import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type Theme = 'light' | 'dark';
type ThemeContextValue = { theme: Theme; toggleTheme: () => void };

// 1. Create. `null` as the default lets us detect a missing provider.
const ThemeContext = createContext<ThemeContextValue | null>(null);

// 2. Provide. The state lives in an ordinary component.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light');
  const value = useMemo(
    () => ({ theme, toggleTheme: () => setTheme(current => (current === 'light' ? 'dark' : 'light')) }),
    [theme],                                     // a new object only when the theme changes
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// 3. Consume, through a custom hook
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}

function Toolbar() {
  // Toolbar passes nothing down. ThemeButton reads the context itself.
  return (
    <header>
      <ThemeButton />
    </header>
  );
}

function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      Switch to {theme === 'light' ? 'dark' : 'light'}
    </button>
  );
}

export function Page() {
  const { theme } = useTheme();
  const colours = theme === 'dark' ? { background: '#222', color: '#fff' } : { background: '#fff', color: '#222' };
  return <p style={{ ...colours, padding: 16 }}>Current theme: {theme}</p>;
}

export default function App() {
  return (
    <ThemeProvider>
      <Toolbar />
      <Page />
    </ThemeProvider>
  );
}
```

**Tricky follow-ups**

- **What is the default value for?** It is used only when there is no provider above the
  component. It is not the initial state.
- **Why `useMemo` on the value?** Without it the provider creates a new object on every
  render, and every consumer re-renders even when nothing changed. See
  [R8](02-react-hooks-state-performance.md).
- **Nested providers.** A component reads the nearest provider above it, so a section of
  the page can override the value.
- **Is Context state management?** No. It only delivers a value. The state is still
  `useState` or `useReducer`.
- **When not to use it.** For values that change many times a second, or as a replacement
  for passing a prop one or two levels.
- **React 19** lets you write `<ThemeContext value={value}>` without `.Provider`, and
  read context with `use(ThemeContext)`.

---

### [+1] R23. How would you handle complex state logic in a React application?

**Say this:** "First I simplify: remove state that can be calculated, group values that
change together, and keep state close to where it is used. If the logic is still complex,
meaning several related fields, many ways to change them, or the same update triggered
from many places, I move it into a reducer with `useReducer`. Each event becomes an
action, and one pure function works out the next state. All the transitions are then in
one place and can be unit tested without rendering anything. If many distant components
need that state I add context or a store, and server data goes to a query library."

| | `useState` | `useReducer` |
|---|---|---|
| Best for | Independent, simple values | Related values with many kinds of update |
| Update logic lives | In each event handler | In one reducer function |
| Testing the logic | Through the component | A pure function: call it with state and an action |
| Passing updates down | Several setter props | One stable `dispatch` |

```tsx
// File: CartReducer.tsx
import { useReducer } from 'react';

type Item = { id: number; name: string; price: number; qty: number };
type CartState = { items: Item[]; coupon: string | null };

// Each action describes what happened, not how the state should change
type CartAction =
  | { type: 'added'; item: Omit<Item, 'qty'> }
  | { type: 'removed'; id: number }
  | { type: 'quantityChanged'; id: number; qty: number }
  | { type: 'couponApplied'; code: string }
  | { type: 'cleared' };

export const initialCart: CartState = { items: [], coupon: null };

// Pure: the same state and action always give the same result, and nothing outside is touched
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'added': {
      const exists = state.items.some(item => item.id === action.item.id);
      const items = exists
        ? state.items.map(item => (item.id === action.item.id ? { ...item, qty: item.qty + 1 } : item))
        : [...state.items, { ...action.item, qty: 1 }];
      return { ...state, items };
    }
    case 'removed':
      return { ...state, items: state.items.filter(item => item.id !== action.id) };
    case 'quantityChanged':
      return action.qty <= 0
        ? { ...state, items: state.items.filter(item => item.id !== action.id) }
        : { ...state, items: state.items.map(item => (item.id === action.id ? { ...item, qty: action.qty } : item)) };
    case 'couponApplied':
      return { ...state, coupon: action.code.trim().toUpperCase() || null };
    case 'cleared':
      return initialCart;
  }
}

// Derived from the state during render. Never stored.
export function cartTotal(state: CartState) {
  const subtotal = state.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return state.coupon === 'SAVE10' ? Math.round(subtotal * 0.9) : subtotal;
}

const PRODUCTS = [
  { id: 1, name: 'Chip set', price: 500 },
  { id: 2, name: 'Card deck', price: 150 },
];

export default function Cart() {
  const [cart, dispatch] = useReducer(cartReducer, initialCart);

  return (
    <main>
      <h1>Shop</h1>
      {PRODUCTS.map(product => (
        <button key={product.id} type="button" onClick={() => dispatch({ type: 'added', item: product })}>
          Add {product.name}
        </button>
      ))}
      <h2>Cart</h2>
      {cart.items.length === 0 && <p>Your cart is empty.</p>}
      <ul>
        {cart.items.map(item => (
          <li key={item.id}>
            {item.name} x {item.qty}{' '}
            <button
              type="button"
              aria-label={`Decrease ${item.name}`}
              onClick={() => dispatch({ type: 'quantityChanged', id: item.id, qty: item.qty - 1 })}
            >
              -
            </button>
            <button
              type="button"
              aria-label={`Increase ${item.name}`}
              onClick={() => dispatch({ type: 'quantityChanged', id: item.id, qty: item.qty + 1 })}
            >
              +
            </button>
            <button type="button" onClick={() => dispatch({ type: 'removed', id: item.id })}>
              Remove {item.name}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => dispatch({ type: 'couponApplied', code: 'save10' })}>
        Apply coupon SAVE10
      </button>
      <button type="button" onClick={() => dispatch({ type: 'cleared' })}>
        Clear cart
      </button>
      <p>
        Total: {cartTotal(cart)}
        {cart.coupon ? ` (coupon ${cart.coupon})` : ''}
      </p>
    </main>
  );
}
```

**Tricky follow-ups**

- **Why must a reducer be pure?** React may call it more than once, and StrictMode does
  so on purpose. A reducer that mutates state or calls an API gives wrong results.
- **Where do API calls go?** In the event handler or an effect, which then dispatches
  actions such as `loaded` or `failed`. Not inside the reducer.
- **Why is `dispatch` useful for performance?** Its identity never changes, so it can be
  passed to memoised children or through context without causing re-renders.
- **How does TypeScript help here?** The action union means a misspelled type or a
  missing field does not compile, and the `switch` is checked for missing cases.
- **Is this Redux?** The same idea, kept inside one component. Redux adds a global store,
  selectors, middleware and DevTools.
- **Multi-step flows** (a wizard, a checkout) are easier as a state machine: a `status`
  field plus the transitions allowed from each status.
- **Why is the total not in state?** It can be calculated from the items. Stored copies
  of derived data go out of sync.

---

### [+1] R24. Controlled vs uncontrolled components

**Say this:** "In a controlled input, React state is the source of truth. The input shows
`value` from state and every keystroke goes through `onChange`, so I can validate,
format or react to each change. In an uncontrolled input, the DOM keeps the value. I set
a starting value with `defaultValue` and read it when I need it, through a ref or
`FormData`. Controlled is the default choice when the UI depends on the value while
typing. Uncontrolled means less code and fewer re-renders for simple forms, and file
inputs are always uncontrolled."

| | Controlled | Uncontrolled |
|---|---|---|
| Value lives in | React state | The DOM |
| Props | `value` and `onChange` | `defaultValue`, and a `ref` or `FormData` |
| Re-render on each keystroke | Yes | No |
| Validate or format while typing | Easy | Awkward |
| Typical use | Live validation, dependent fields | Simple forms, file inputs, large forms |

```tsx
// File: ControlledVsUncontrolled.tsx
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

function ControlledForm({ onSave }: { onSave: (name: string) => void }) {
  const [name, setName] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(name);
  };

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="controlled-name">Name (controlled)</label>{' '}
      <input
        id="controlled-name"
        value={name}                                                    // React decides what the input shows
        onChange={event => setName(event.target.value.toUpperCase())}   // every keystroke passes through here
      />{' '}
      <button type="submit" disabled={name.length < 3}>
        Save controlled
      </button>
      <p>{name.length} characters</p>
    </form>
  );
}

function UncontrolledForm({ onSave }: { onSave: (name: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(inputRef.current?.value ?? '');                // read the DOM only when the value is needed
  };

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="uncontrolled-name">Name (uncontrolled)</label>{' '}
      <input id="uncontrolled-name" ref={inputRef} defaultValue="Guest" />{' '}
      <button type="submit">Save uncontrolled</button>
    </form>
  );
}

export default function App() {
  const [saved, setSaved] = useState<string[]>([]);
  const save = (name: string) => setSaved(list => [...list, name]);
  return (
    <main>
      <ControlledForm onSave={save} />
      <UncontrolledForm onSave={save} />
      <p>Saved: {saved.length ? saved.join(', ') : 'nothing yet'}</p>
    </main>
  );
}
```

**Tricky follow-ups**

- **The warning "changing an uncontrolled input to be controlled".** `value` started as
  `undefined` and later became a string. Start with `''`, not `undefined`.
- **`value` without `onChange`** makes the input read-only, and React warns about it.
- **`value` vs `defaultValue`.** `defaultValue` is used once, when the input is created.
  Changing it later does nothing.
- **Why is a file input always uncontrolled?** Its value can only be set by the user, for
  security. Read `event.target.files`.
- **Which does React Hook Form use?** Uncontrolled inputs through refs, which is why
  typing does not re-render the whole form.
- **Resetting an uncontrolled form.** Call `form.reset()`, or give the form a new `key`.
- **The same idea for components.** A component whose state is driven by props (`value`,
  `onChange`) is controlled by its parent. One that keeps its own state is uncontrolled.

---

### [+8] R25. How do you avoid unnecessary re-renders, and how do you find which component causes them?

Asked as: "How do you avoid unnecessary re-renders?", "How do you optimize unnecessary
re-renders?", "How would you identify which React component is causing unnecessary
re-renders?", "Explain advanced rendering optimization techniques (memoization,
virtualization, batching, concurrent rendering)", "Why unnecessary React renders happen",
"How do you optimize a slow-rendering React component?", "How does React manage
re-renders (useMemo, useCallback, React.memo)?"

**Say this:** "I find them before I fix them. In the React DevTools Profiler I record the
interaction and look at which components rendered, how long they took, and why, with the
'record why each component rendered' setting on. A re-render is only a problem when it is
slow or happens very often. The usual causes are state that lives too high in the tree,
new object or function props on every render, and a context value that changes. I fix
them in this order: move the state down, pass expensive parts as `children`, split the
context, and only then add `React.memo` with stable props. For long lists I virtualise,
and for slow updates I use a transition."

| Cause | How to recognise it | Fix |
|---|---|---|
| State lives too high | Typing in one input re-renders the whole page | Move the state into the component that uses it |
| Parent re-renders an expensive child | The child renders with identical props | `React.memo`, or pass it as `children` |
| New object, array or function props | A memoised child still re-renders | `useMemo`, `useCallback`, or move the value outside the component |
| Context value changes | Every consumer renders together | Memoise the value, split the context, or use a store with selectors |
| Unstable or index keys | Rows remount instead of updating | Stable ids as keys |
| Thousands of rows | Each render is slow even when it is needed | Virtualise the list |

```tsx
// 1. Move state down: typing now re-renders SearchBox only
function Page() {
  return (
    <>
      <SearchBox />
      <ExpensiveTable />
    </>
  );
}

// 2. Pass the expensive part as children. It is created by the parent, so it does not re-render with ColorPicker.
function ColorPicker({ children }: { children: ReactNode }) {
  const [color, setColor] = useState('#000000');
  return (
    <div style={{ color }}>
      <input type="color" value={color} onChange={event => setColor(event.target.value)} />
      {children}
    </div>
  );
}

// 3. Memoise, and keep the props stable
const Row = memo(function Row({ player, onSelect }: RowProps) {
  return <li onClick={() => onSelect(player.id)}>{player.name}</li>;
});
const handleSelect = useCallback((id: number) => setSelectedId(id), []);

// A debugging hook: logs which props changed since the last render
function useWhyDidYouRender(name: string, props: Record<string, unknown>) {
  const previous = useRef(props);
  useEffect(() => {
    const keys = Object.keys({ ...previous.current, ...props });
    const changed = keys.filter(key => !Object.is(previous.current[key], props[key]));
    if (changed.length > 0) console.log(`${name} re-rendered because of:`, changed);
    previous.current = props;
  });
}
```

**Tricky follow-ups**

- **Is every re-render bad?** No. Rendering is usually cheap, and the DOM changes only
  where the output differs. Optimise what a measurement shows to be slow.
- **Other ways to see re-renders.** "Highlight updates when components render" in React
  DevTools, a `console.log` in the component body, or the `<Profiler>` component.
- **`React.memo` did not help.** One prop is a new reference every time: an inline
  object, an inline arrow function, or JSX passed as `children`.
- **Does `memo` cost anything?** A props comparison on every render, and more code to
  maintain. On a component whose props always change, it is pure overhead.
- **Where do batching and concurrent rendering fit?** Batching merges several state
  updates into one render. Transitions and `useDeferredValue` do not remove renders. They
  make them interruptible, so urgent updates are not blocked.
- **React Compiler** adds memoisation automatically at build time, which removes much of
  the manual `useMemo` and `useCallback`.

Runnable demos: [R3](02-react-hooks-state-performance.md) for `memo` and `useCallback`,
[R8](02-react-hooks-state-performance.md) for context, and
[R11](02-react-hooks-state-performance.md) for virtualisation.

---

### [+1] R26. Lazy loading and code splitting

**Say this:** "By default the bundler puts the whole app in one JavaScript file, so users
download code for screens they may never open. Code splitting breaks it into chunks that
load on demand. In React I use `React.lazy` with a dynamic `import()` and wrap the lazy
component in `Suspense` with a fallback. I split by route first, then heavy components
that are not visible at first, such as charts, editors and modals. The result is a
smaller first download and a faster first render."

```tsx
const AdminPage = lazy(() => import('./pages/AdminPage'));     // a separate chunk, downloaded on first use
const ReportChart = lazy(() => import('./components/ReportChart'));

const routes = (
  <Suspense fallback={<p role="status">Loading page…</p>}>
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  </Suspense>
);

// A heavy library loaded only when the user asks for it
async function exportReport(rows: Row[]) {
  const { buildSpreadsheet } = await import('./lib/spreadsheet');
  buildSpreadsheet(rows);
}

// Start downloading on hover, so the click feels instant
const preloadAdmin = () => import('./pages/AdminPage');
const adminLink = (
  <Link to="/admin" onMouseEnter={preloadAdmin} onFocus={preloadAdmin}>
    Admin
  </Link>
);
```

**Tricky follow-ups**

- **`React.lazy` needs a default export.** For a named export, map it:
  `import('./x').then(module => ({ default: module.Chart }))`.
- **The chunk fails to load.** After a deploy, an old tab asks for a chunk file that no
  longer exists. Wrap lazy routes in an error boundary that offers a reload.
- **What should not be lazy?** Anything visible on first paint. It would add a request
  and a loading state to the most important content.
- **Too many tiny chunks** means many requests. Split where the saving is real: routes
  and large libraries.
- **Code splitting vs tree shaking.** Tree shaking removes code that is never imported.
  Code splitting delays code that is used later.
- **How do you find what to split?** A bundle analyser shows which modules are largest.
- **Lazy loading is not only for code.** Images use `loading="lazy"`, and data loads on
  scroll or when a tab is opened.

---

### [+1] R27. How would you optimise images in a React application?

**Say this:** "Images are usually the largest part of a page, so I work through a
checklist. Use a modern format, WebP or AVIF, and SVG for icons. Serve the right size for
the screen with `srcset` and `sizes` instead of one huge file. Lazy-load images below the
fold. Always set `width` and `height` so the page does not jump when they load. The main
image at the top of the page is the opposite case: load it early and with high priority,
never lazily. Then compress, and serve through a CDN with long cache times. In Next.js,
`next/image` does most of this for me."

```html
<!-- Below the fold: lazy, sized, with responsive sources -->
<img
  src="/img/table-800.webp"
  srcset="/img/table-400.webp 400w, /img/table-800.webp 800w, /img/table-1600.webp 1600w"
  sizes="(min-width: 768px) 50vw, 100vw"
  width="800"
  height="600"
  loading="lazy"
  decoding="async"
  alt="Players at the final table"
/>

<!-- The main image at the top of the page: load it first, never lazily -->
<img src="/img/hero-1200.webp" width="1200" height="600" fetchpriority="high" alt="Club entrance" />

<!-- Modern format with a fallback for old browsers -->
<picture>
  <source srcset="/img/logo.avif" type="image/avif" />
  <source srcset="/img/logo.webp" type="image/webp" />
  <img src="/img/logo.png" width="200" height="80" alt="Club logo" />
</picture>
```

| Problem | Fix | Metric it improves |
|---|---|---|
| File too large | WebP or AVIF, compression | LCP, data used |
| Desktop image sent to phones | `srcset` and `sizes` | LCP |
| Off-screen images loaded at once | `loading="lazy"` | Initial load |
| Page jumps as images arrive | `width` and `height`, or `aspect-ratio` | CLS |
| Main image arrives late | `fetchpriority="high"`, preload | LCP |
| Same image downloaded on every visit | CDN and long cache headers with hashed file names | Repeat visits |

**Tricky follow-ups**

- **Why does lazy-loading the hero image hurt?** The browser waits until layout to learn
  that it is visible, which delays the Largest Contentful Paint.
- **Importing an image in JavaScript.** Small ones may be inlined into the bundle as
  base64, which grows the JavaScript. Keep large images as separate files.
- **Icons.** Inline SVG or an SVG sprite: sharp at any size and tiny.
- **A long list of images.** Lazy-load, and virtualise the list if it is very long.
- **Blur-up placeholders.** Show a tiny blurred version first, so there is no empty box.
- **`alt` text** is required for accessibility. Use `alt=""` for decorative images.

---

### [+2] R28. How do you structure reusable components and avoid code duplication?

**Say this:** "I reuse at three levels. UI: small presentational components with a clear
props interface, combined through `children` instead of growing one component with more
and more flags. Logic: custom hooks for stateful behaviour such as fetching, debouncing
or form handling. Plain logic: utility functions and one API layer, with no React in
them. I do not abstract on the first repetition. I wait until the same thing appears a
third time, because the wrong abstraction costs more than a little duplication."

```tsx
// 1. One component with variants, instead of PrimaryButton, DangerButton and SmallButton
type ButtonProps = ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'danger' };

function Button({ variant = 'primary', className = '', ...rest }: ButtonProps) {
  return <button className={`btn btn-${variant} ${className}`} {...rest} />;   // every native button prop still works
}

// 2. Composition: the card owns the frame, the caller owns the content
function Card({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <header>
        <h2>{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

const playerCard = (
  <Card title="Players" actions={<Button variant="secondary">Add player</Button>}>
    <PlayerTable />
  </Card>
);

// 3. Shared behaviour goes into a hook, and shared plain logic into a function
const debouncedQuery = useDebouncedValue(query, 300);
const formatChips = (amount: number) => new Intl.NumberFormat('en-IN').format(amount);
```

| What repeats | Where it goes |
|---|---|
| The same markup and styling | A presentational component with props |
| The same layout around different content | A component that takes `children` or slot props |
| The same state, effects and cleanup | A custom hook |
| The same calculation or formatting | A utility function |
| The same request code | One API client, plus a function per endpoint |
| The same constants and types | A shared module |

**Tricky follow-ups**

- **A component with fifteen boolean props.** It is trying to be several components.
  Split it, or let the caller compose the parts.
- **When is duplication the better choice?** When two pieces of code look alike but
  change for different reasons. Merging them ties unrelated features together.
- **How do you keep shared components consistent across teams?** A component library
  with documentation, usually Storybook, and design tokens for colours and spacing. See
  [system design D7](system-design/03-architecture-questions.md).
- **Why spread the remaining props?** So the component accepts `onClick`, `disabled`,
  `aria-label` and the rest without listing each one.
- **Where do shared components live?** In a `shared` or `ui` folder. A component used by
  one feature stays in that feature until a second one needs it.

---

### R29. What is new in React 19?

**Say this:** "React 19 is mainly about async work and forms. Actions let me pass an
async function to a form or a transition, and React tracks the pending state, errors and
optimistic updates for me through `useActionState`, `useFormStatus` and `useOptimistic`.
The new `use` function reads a promise or a context during render. `ref` is now an
ordinary prop, so `forwardRef` is no longer needed. Components can render `<title>` and
`<meta>` tags directly, and Server Components and Server Actions are stable."

| Feature | What it does |
|---|---|
| Actions | Async functions passed to `<form action={...}>` or `startTransition`. Pending and error handling are built in. |
| `useActionState` | Returns the result of the last action, a form action to use, and `isPending` |
| `useFormStatus` | Lets a button inside a form know that the form is submitting |
| `useOptimistic` | Shows a temporary value while an action runs, then returns to the real state |
| `use(promise)`, `use(Context)` | Reads a promise (with Suspense) or a context during render. May be called conditionally. |
| `ref` as a prop | Function components receive `ref` like any other prop. No `forwardRef`. |
| `<Context value={...}>` | The context itself can be used as the provider |
| Ref cleanup | A ref callback can return a cleanup function |
| Document metadata | `<title>`, `<meta>` and `<link>` rendered in a component are moved to `<head>` |
| Server Components, Server Actions | Stable. Components that run only on the server, and server functions called from the client. |
| Better errors | Hydration mismatches show a diff of what differed |

```tsx
function RenameForm({ currentName }: { currentName: string }) {
  const [error, submitAction, isPending] = useActionState(
    async (_previousError: string | null, formData: FormData) => {
      const result = await renamePlayer(String(formData.get('name')));
      return result.ok ? null : result.message;          // the returned value becomes the new state
    },
    null,
  );

  return (
    <form action={submitAction}>
      <input name="name" defaultValue={currentName} />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Saving…' : 'Rename'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

// `ref` arrives as a normal prop
function TextInput({ ref, ...props }: ComponentProps<'input'>) {
  return <input ref={ref} {...props} />;
}

// use(): the component suspends until the promise resolves
function Comments({ commentsPromise }: { commentsPromise: Promise<Comment[]> }) {
  const comments = use(commentsPromise);
  return (
    <ul>
      {comments.map(comment => (
        <li key={comment.id}>{comment.text}</li>
      ))}
    </ul>
  );
}
```

These snippets follow the React 19 documentation. They were not run here, because the
tested examples on this page use React 18.

**Tricky follow-ups**

- **Is the React Compiler part of React 19?** No. It is a separate build-time tool that
  adds memoisation automatically. It is often mentioned together with React 19.
- **What was removed?** `ReactDOM.render` (use `createRoot`), string refs, and
  `propTypes` and `defaultProps` on function components.
- **`use` vs `useEffect` for data.** `use` reads a promise that was created outside the
  render, for example by a framework or a cache. Creating a new promise during every
  render would suspend forever.
- **Can `use` be called in a condition?** Yes. It is the one exception to the rule about
  calling hooks at the top level.
- **Do I have to use Server Components?** No. They need a framework such as Next.js. A
  client-only React 19 app works as before.

---

### [+1] R30. What are React Hooks? Which hooks have you used?

**Say this:** "Hooks are functions that let a function component use React features:
state, effects, context, refs. They replaced most class components, and they let me pull
logic out into custom hooks. They have two rules: call them at the top level, never
inside a condition or loop, and call them only from components or other hooks."

Answer with the hook, what it is for, and where you used it in your own project.

| Hook | Use it for | A typical use in a project |
|---|---|---|
| `useState` | A value the UI shows | Form fields, open or closed, selected row |
| `useEffect` | Synchronising with something outside React | Fetching, subscriptions, timers, document title |
| `useRef` | A value that should not cause a render, or a DOM node | Focusing an input, timer ids, the latest callback |
| `useContext` | Reading a value provided higher up | Theme, logged-in user, language |
| `useReducer` | State with many kinds of update | A cart, a multi-step form |
| `useMemo` | Caching an expensive calculation | Filtering and sorting a large list |
| `useCallback` | A stable function reference | Handlers passed to memoised children |
| `useLayoutEffect` | Reading layout before paint | Measuring an element to position a tooltip |
| `useId` | Unique ids that match on server and client | Linking a label to an input |
| `useTransition` | Marking an update as non-urgent | Switching tabs with a slow panel |
| `useDeferredValue` | Letting a value lag behind | Filtering a long list while typing |
| `useSyncExternalStore` | Subscribing to a store outside React | Online status, a custom store |
| `useImperativeHandle` | Exposing methods to a parent through a ref | A modal with `open()` and `close()` |

**Tricky follow-ups**

- **Why can hooks not be called conditionally?** React matches each hook call to its
  stored state by call order. A hook that runs on one render and not the next shifts
  every hook after it.
- **Hooks vs class lifecycle methods.** See
  [R2](02-react-hooks-state-performance.md).
- **A hook you wrote yourself.** Have one ready to describe. See R20.
- **Do hooks replace Redux?** `useReducer` with context covers small cases. They do not
  give you selectors, middleware or DevTools.

---

### [+1] R31. Output-based React questions: hooks, state updates and rendering

Predict what each puzzle logs, then run the file and check. The expected logs below are
without StrictMode. With StrictMode in development, render logs can appear twice and
effects run an extra setup and cleanup on mount.

```tsx
// File: OutputPuzzles.tsx
import { useEffect, useLayoutEffect, useState } from 'react';

// Puzzle 1: click once. What is logged, and what does the button show?
export function Puzzle1() {
  const [count, setCount] = useState(0);
  console.log('P1 render', count);
  const handleClick = () => {
    setCount(count + 1);
    setCount(count + 1);
    console.log('P1 in handler', count);
  };
  return <button type="button" onClick={handleClick}>Puzzle 1: {count}</button>;
}

// Puzzle 2: click once. What does the button show?
export function Puzzle2() {
  const [count, setCount] = useState(0);
  console.log('P2 render', count);
  const handleClick = () => {
    setCount(c => c + 1);
    setCount(c => c + 1);
    setCount(5);
    setCount(c => c + 1);
  };
  return <button type="button" onClick={handleClick}>Puzzle 2: {count}</button>;
}

// Puzzle 3: in which order do these log on mount, and after one click?
function Child() {
  console.log('P3 child render');
  useEffect(() => {
    console.log('P3 child effect');
    return () => console.log('P3 child cleanup');
  });
  return null;
}
export function Puzzle3() {
  const [n, setN] = useState(0);
  console.log('P3 parent render');
  useLayoutEffect(() => {
    console.log('P3 parent layout effect');
  });
  useEffect(() => {
    console.log('P3 parent effect');
    return () => console.log('P3 parent cleanup');
  });
  return (
    <>
      <button type="button" onClick={() => setN(n + 1)}>Puzzle 3: {n}</button>
      <Child />
    </>
  );
}

// Puzzle 4: click "Mutate", then "Replace". What is logged after each click?
export function Puzzle4() {
  const [user, setUser] = useState({ name: 'Anu' });
  console.log('P4 render', user.name);
  const mutate = () => {
    user.name = 'Ravi';
    setUser(user);
  };
  const replace = () => setUser({ ...user, name: `${user.name} Kumar` });
  return (
    <p>
      Puzzle 4: {user.name}{' '}
      <button type="button" onClick={mutate}>Mutate</button>{' '}
      <button type="button" onClick={replace}>Replace</button>
    </p>
  );
}

// Puzzle 5: click once. What does the timeout log?
export function Puzzle5() {
  const [count, setCount] = useState(0);
  const handleClick = () => {
    setCount(count + 1);
    setTimeout(() => console.log('P5 timeout sees', count), 0);
  };
  return <button type="button" onClick={handleClick}>Puzzle 5: {count}</button>;
}

export default function App() {
  return (
    <main>
      <Puzzle1 />
      <Puzzle2 />
      <Puzzle3 />
      <Puzzle4 />
      <Puzzle5 />
    </main>
  );
}
```

| Puzzle | Logs | Why |
|---|---|---|
| 1 | `P1 in handler 0`, then `P1 render 1`. The button shows 1. | `count` is 0 for the whole handler, so both calls set 1. The two updates are batched into one render. |
| 2 | `P2 render 6`. | Updates are applied in order to the pending value: 0 → 1 → 2 → 5 → 6. One render. |
| 3, mount | `parent render`, `child render`, `parent layout effect`, `child effect`, `parent effect` | Render goes parent to child. Layout effects run before any `useEffect`. Effects run child first, then parent. |
| 3, click | `parent render`, `child render`, `parent layout effect`, `child cleanup`, `parent cleanup`, `child effect`, `parent effect` | Before the new effects run, React runs every cleanup from the previous render. |
| 4, Mutate | Nothing is logged. The screen still shows Anu. | The same object was passed to `setUser`, so React saw no change and skipped the render. The object now says Ravi, but the screen does not. |
| 4, Replace | `P4 render Ravi Kumar` | A new object triggers a render, and the earlier mutation becomes visible. This is why mutated state shows up "later" and looks like a random bug. |
| 5 | `P5 timeout sees 0`. The button shows 1. | The timeout callback closed over the `count` of the render in which it was created. |

More to try yourself: move `setCount` after an `await` (still batched in React 18), put a
`key` that changes on a component (its state resets), and call `setState` inside
`useEffect` without a dependency array (an endless loop).

---

### [+1] R32. The value inside your interval callback is always the old one. Why?

**Say this:** "It is a stale closure. The interval callback was created during one
render, and it keeps the variables of that render forever. If the effect has an empty
dependency array, the callback is from the first render, so it always sees the first
value. There are three fixes. If I only need the previous value to compute the next one,
I use the updater form, `setCount(c => c + 1)`, which does not read the variable at all.
If the callback must read a prop or state, I keep the latest value in a ref and read
`ref.current`. Or I add the value to the dependency array, which recreates the interval
every time it changes."

```tsx
// File: IntervalCounter.tsx
import { useEffect, useRef, useState } from 'react';

// Bug: the callback belongs to the first render, where count was 0
function BrokenCounter({ tickMs }: { tickMs: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setCount(count + 1), tickMs);   // always 0 + 1
    return () => clearInterval(timer);
  }, [tickMs]);                                        // count is used inside but not listed here
  return <p>Broken: {count}</p>;
}

// Fix 1: do not read count. Ask React for the latest value.
function UpdaterCounter({ tickMs }: { tickMs: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setCount(current => current + 1), tickMs);
    return () => clearInterval(timer);
  }, [tickMs]);
  return <p>Fixed with an updater: {count}</p>;
}

// Fix 2: the callback has to read another value, so keep the latest one in a ref
function StepCounter({ tickMs }: { tickMs: number }) {
  const [count, setCount] = useState(0);
  const [step, setStep] = useState(1);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;                            // refreshed after every render
  });

  useEffect(() => {
    const timer = setInterval(() => setCount(current => current + stepRef.current), tickMs);   // reads the newest step
    return () => clearInterval(timer);
  }, [tickMs]);                                        // the interval is created once and never restarted

  return (
    <p>
      Fixed with a ref: {count}{' '}
      <button type="button" onClick={() => setStep(value => value + 1)}>
        Step is {step}. Increase it.
      </button>
    </p>
  );
}

export default function App({ tickMs = 1000 }: { tickMs?: number }) {
  return (
    <main>
      <BrokenCounter tickMs={tickMs} />
      <UpdaterCounter tickMs={tickMs} />
      <StepCounter tickMs={tickMs} />
    </main>
  );
}
```

The broken counter reaches 1 and stays there. The other two keep counting.

**Tricky follow-ups**

- **Why does adding `count` to the dependencies also work?** The effect re-runs on every
  change, so each interval has a fresh callback. But the timer is torn down and recreated
  every tick, which can drift and wastes work.
- **Who catches this before production?** The lint rule `react-hooks/exhaustive-deps`
  reports that `count` is missing.
- **The same bug elsewhere.** Event listeners added once, WebSocket handlers, `setTimeout`
  callbacks and debounced functions all keep the values of the render that created them.
- **Why not read state from a ref everywhere?** Changing a ref does not re-render. Refs
  are for values a callback needs to read, not for values the screen shows.
- **A reusable version.** A `useInterval(callback, delay)` hook stores the latest
  callback in a ref and sets the interval once.

---

### [+2] R33. Memory keeps climbing every time a modal is opened and closed. What leaked?

**Say this:** "Something created when the modal opens is still reachable after it closes,
so the garbage collector cannot free it. The usual suspects are an event listener on
`window` or `document`, an interval or timeout, a subscription or socket, or an observer
that was never removed in the effect's cleanup. That callback holds the modal's props
and state through its closure, so all of the modal's data stays in memory. Every
open-and-close adds another copy. I confirm it with heap snapshots, then add the missing
cleanup."

```tsx
// File: LeakyModal.tsx
import { useCallback, useEffect, useRef, useState } from 'react';

function Modal({ id, leaky, onClose }: { id: number; leaky: boolean; onClose: () => void }) {
  // Stands in for heavy data the modal owns
  const [rows] = useState(() => Array.from({ length: 50_000 }, (_, index) => `row ${index}`));

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      console.log(`Escape handled by modal ${id}, which still holds ${rows.length} rows`);
      onClose();
    };
    window.addEventListener('keydown', handleKey);
    if (leaky) return;                                 // bug: nothing ever removes the listener
    return () => window.removeEventListener('keydown', handleKey);   // fix: remove it when the modal goes away
  }, [id, leaky, onClose, rows]);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Modal ${id}`} style={{ border: '2px solid #333', padding: 16, margin: 16 }}>
      <p>
        Modal {id} ({leaky ? 'leaky' : 'fixed'}). Press Escape or use the button.
      </p>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState<{ id: number; leaky: boolean } | null>(null);
  const nextId = useRef(1);
  const close = useCallback(() => setOpen(null), []);
  const openModal = (leaky: boolean) => setOpen({ id: nextId.current++, leaky });

  return (
    <main>
      <p>Open and close the leaky modal three times with its button. Then press Escape and read the console.</p>
      <button type="button" onClick={() => openModal(true)}>
        Open leaky modal
      </button>{' '}
      <button type="button" onClick={() => openModal(false)}>
        Open fixed modal
      </button>
      {open && <Modal key={open.id} id={open.id} leaky={open.leaky} onClose={close} />}
    </main>
  );
}
```

After three leaky modals, one press of Escape logs three lines, one for each modal that
is no longer on the screen. Each of those closed modals still holds its 50,000 rows.

How to prove a leak with DevTools:

1. Open the Memory panel and take a heap snapshot.
2. Open and close the modal ten times.
3. Run garbage collection (the bin icon) and take a second snapshot.
4. Choose "Comparison". Objects whose count grew by ten or a multiple of ten are the
   leak.
5. Search for "Detached" to find DOM nodes that were removed from the page but are still
   referenced. The retainers list shows what is holding them.

| What leaks | Cleanup |
|---|---|
| `addEventListener` on `window` or `document` | `removeEventListener` with the same function, or pass an `AbortSignal` |
| `setInterval`, `setTimeout` | `clearInterval`, `clearTimeout` |
| WebSocket, EventSource, store subscription | `close()` or `unsubscribe()` |
| `IntersectionObserver`, `ResizeObserver`, `MutationObserver` | `disconnect()` |
| A request still in flight | `AbortController.abort()` |
| A module-level cache or array that only grows | A size limit, or `WeakMap` |

**Tricky follow-ups**

- **Why does a leaked listener keep so much alive?** The function closes over the
  component's props and state, and those reference the DOM nodes and data.
- **`removeEventListener` did nothing.** It must receive the same function reference
  that was added. An inline arrow in both calls creates two different functions.
- **Is it a leak if memory drops after a while?** No. Memory that is freed on the next
  collection is normal. A leak grows with every repetition and never comes back down.
- **Third-party widgets** (charts, maps, editors) usually have a `destroy()` method that
  has to be called in the cleanup.
- **Memory grows after every page navigation.** A single-page app never reloads, so
  whatever a route leaves behind stays for the whole session: listeners on `window`,
  timers, socket subscriptions, a store or cache that keeps the data of every page
  visited, and module-level arrays. Take a snapshot, go back and forth between two routes
  ten times, take another, and see which objects grew and what is holding them. Clean up
  in each effect, and give caches a size or time limit.
- **How would you notice this in production?** The tab gets slower the longer it stays
  open, and long sessions crash. Memory can also be sampled and sent to monitoring.

---

### R34. A hydration mismatch shows up only in production, never locally. What do you check first?

**Say this:** "Hydration fails when the HTML the server sent differs from what React
renders first in the browser. If it happens only in production, I look for what is
different there. First I run the production build locally, because the development build
behaves differently and gives full error messages. Then I check anything that depends on
the environment: dates and numbers formatted with a different timezone or locale on the
server than in the user's browser, environment variables that differ between server and
client, and whatever sits in front of the app, such as a CDN that rewrites or caches the
HTML. I also check for old cached HTML being hydrated by a newer JavaScript bundle after
a deploy."

| Suspect | Why it appears only in production | Fix |
|---|---|---|
| Timezone and locale | Servers usually run in UTC with an English locale. Locally, server and browser are the same machine. | Format after hydration, or pass the timezone and locale explicitly |
| `Date.now()`, `Math.random()` | Different values on the server and in the browser | Generate once and pass down. `useId` for ids. |
| Environment variables | A value exists on the server but not in the client bundle, or the other way round | Use public variables for anything rendered on both sides |
| CDN or proxy changes the HTML | Minification, injected scripts and email obfuscation happen after React produced the HTML | Turn off the rewriting feature for those pages |
| Stale HTML with new JavaScript | The CDN serves cached HTML from the previous release | Version HTML and assets together. Do not cache HTML for long. |
| Per-user rendering | Cookies, feature flags, A/B tests or device detection differ between server and client | Decide once on the server and pass the result |
| Browser extensions | They add attributes or nodes before React hydrates | Cannot be fixed. Confirm in a clean profile and filter from error reports. |
| Invalid HTML nesting | A `<div>` inside a `<p>` is repaired by the browser, so the DOM no longer matches | Fix the markup |

```tsx
// Mismatch: the server (UTC) and the browser (for example IST) format the same moment differently
function LastSeen({ date }: { date: string }) {
  return <time>{new Date(date).toLocaleString()}</time>;
}

// Fix 1: render identical text on both sides, then switch to the local format after hydration
function LastSeenFixed({ date }: { date: string }) {
  const [text, setText] = useState(() => new Date(date).toISOString());   // the same on the server and the client
  useEffect(() => setText(new Date(date).toLocaleString()), [date]);      // effects run only in the browser
  return <time dateTime={date}>{text}</time>;
}

// Fix 2: for one text node that is expected to differ
const clock = <time suppressHydrationWarning>{new Date().toLocaleTimeString()}</time>;
```

**Tricky follow-ups**

- **The production error is unreadable** ("Minified React error #418"). Open the URL in
  the message to decode it, and use source maps. React 19 prints a diff of what differed.
- **What does React do after a mismatch?** It throws away the server HTML for that part
  and renders it again on the client. The page works, but the user may see a flicker and
  the benefit of server rendering is lost.
- **`typeof window !== 'undefined'` during render** is a classic cause: the server takes
  one branch and the browser the other. Read browser-only values in an effect.
- **Is `suppressHydrationWarning` a fix?** Only for a single text node that must differ,
  such as a timestamp. It hides the warning one level deep and does not fix structure.
- **A component that can never render on the server** (it needs `window`): load it on the
  client only, for example `dynamic(() => import('./Map'), { ssr: false })` in Next.js.
- **How do you find the element?** Compare "View source" (the server HTML) with the DOM
  after hydration, around the component named in the error.

---

### R35. A streaming response re-renders the chat on every token and the page stutters. What changes?

**Say this:** "Tokens can arrive dozens of times a second. If each one calls `setState`
near the top of the chat, the whole message list re-renders every time. I change three
things. One: I do not set state per token. I collect tokens in a ref and flush them to
state on a timer or once per animation frame, so there are a few renders a second however
fast the tokens come. Two: I keep the streaming text in its own small component, so only
that component re-renders. Three: finished messages are memoised, and a long history is
virtualised. Expensive work on the text, such as parsing Markdown, is done on the flushed
text and not per token."

```tsx
// File: StreamingChat.tsx
import { memo, useCallback, useEffect, useRef, useState } from 'react';

type Message = { id: number; text: string };
// Calls onToken for each piece of text and onDone at the end. Returns a function that stops the stream.
type TokenSource = (onToken: (token: string) => void, onDone: () => void) => () => void;

const ANSWER = 'Streaming sends the answer in small pieces so the reader can start before all of it is ready. '.repeat(8);

// Fake stream: one word every 10ms
const fakeStream: TokenSource = (onToken, onDone) => {
  const words = ANSWER.trim().split(' ');
  let index = 0;
  const timer = setInterval(() => {
    if (index < words.length) {
      onToken(`${words[index]} `);
      index += 1;
    } else {
      clearInterval(timer);
      onDone();
    }
  }, 10);
  return () => clearInterval(timer);
};

// Finished messages never change, so memo lets them skip renders
const MessageBubble = memo(function MessageBubble({ message }: { message: Message }) {
  console.log('render bubble', message.id);
  return <p>{message.text}</p>;
});

// The only component that re-renders while tokens arrive
function StreamingAnswer({ source, flushMs, onDone }: { source: TokenSource; flushMs: number; onDone: (text: string) => void }) {
  const [text, setText] = useState('');
  const bufferRef = useRef('');                        // tokens collect here without causing renders
  console.log('render streaming answer');

  useEffect(() => {
    bufferRef.current = '';
    const flush = () => setText(bufferRef.current);    // one state update for however many tokens arrived
    const timer = setInterval(flush, flushMs);
    const stop = source(
      token => {
        bufferRef.current += token;                    // no setState here
      },
      () => {
        clearInterval(timer);
        onDone(bufferRef.current);
      },
    );
    return () => {
      clearInterval(timer);
      stop();                                          // the user left: stop reading the stream
    };
  }, [source, flushMs, onDone]);

  return <p aria-busy="true">{text}</p>;
}

export function Chat({ source = fakeStream, flushMs = 100 }: { source?: TokenSource; flushMs?: number }) {
  const [messages, setMessages] = useState<Message[]>([{ id: 1, text: 'Hi! Press Ask.' }]);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleDone = useCallback((text: string) => {
    setMessages(list => [...list, { id: list.length + 1, text }]);
    setIsStreaming(false);
  }, []);

  return (
    <section>
      {messages.map(message => (
        <MessageBubble key={message.id} message={message} />
      ))}
      {isStreaming && <StreamingAnswer source={source} flushMs={flushMs} onDone={handleDone} />}
      <button type="button" disabled={isStreaming} onClick={() => setIsStreaming(true)}>
        Ask
      </button>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Chat</h1>
      <Chat />
    </main>
  );
}
```

The fake stream sends about 130 words in roughly 1.4 seconds. The console shows 15 to 20
`render streaming answer` lines instead of 130, and `render bubble 1` only once.

**Tricky follow-ups**

- **Why a ref for the buffer?** Changing a ref does not render. State is updated only
  when the timer fires.
- **Timer or `requestAnimationFrame`?** `requestAnimationFrame` flushes at most once per
  painted frame and stops when the tab is hidden. A timer gives a fixed rate. Either is
  far better than one render per token.
- **Would `useDeferredValue` or a transition solve it?** They keep the page responsive by
  making the renders interruptible, but React still starts a render for each update.
  Fewer updates is the real fix.
- **Markdown and code highlighting.** Parsing the whole answer on every flush gets slower
  as it grows. Parse only the last, unfinished block, or parse less often.
- **Auto-scroll.** Follow the stream only when the user is already at the bottom. If they
  scrolled up to read, do not pull them back down.
- **Screen readers.** Do not announce every token. Mark the region `aria-busy` while
  streaming and announce the finished answer.
- **The user navigates away or presses Stop.** The cleanup stops the stream, which for a
  real request means `AbortController.abort()`.

Reading a real streamed response with `fetch` is in
[W14](09-web-apis-and-production.md).

---

### R36. A virtualised list is fast, but keyboard focus and screen readers fall apart. How do you fix it without giving up virtualisation?

**Say this:** "Virtualisation removes rows from the DOM, and that is exactly what breaks
things. A focused row can be unmounted, which throws focus back to the page. A screen
reader counts only the rendered rows, so it says 'item 3 of 13' instead of '3 of 10,000'.
And arrow keys cannot reach a row that does not exist. I fix each one. Focus stays on the
list container, and `aria-activedescendant` points at the active row, so nothing that has
focus is ever removed. Each row carries `aria-setsize` and `aria-posinset` with its real
position. The key handler moves an index, not DOM focus, and scrolls that row into view.
And the active row is always rendered, even when it is scrolled out of the window."

```tsx
// File: VirtualListbox.tsx
import { useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

const ROW_HEIGHT = 32;
const LIST_HEIGHT = 320;
const EXTRA_ROWS = 3;

export function VirtualListbox({ items, label }: { items: string[]; label: string }) {
  const [scrollTop, setScrollTop] = useState(0);
  const [active, setActive] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const first = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - EXTRA_ROWS);
  const last = Math.min(items.length, Math.ceil((scrollTop + LIST_HEIGHT) / ROW_HEIGHT) + EXTRA_ROWS);
  const indexes: number[] = [];
  for (let index = first; index < last; index++) indexes.push(index);
  // The active row is always in the DOM, even when it is scrolled out of the window
  if (items.length > 0 && (active < first || active >= last)) indexes.push(active);

  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(items.length - 1, index));
    setActive(next);
    // Scroll just far enough to bring the active row into view
    const rowTop = next * ROW_HEIGHT;
    let nextScrollTop = scrollTop;
    if (rowTop < scrollTop) nextScrollTop = rowTop;
    else if (rowTop + ROW_HEIGHT > scrollTop + LIST_HEIGHT) nextScrollTop = rowTop + ROW_HEIGHT - LIST_HEIGHT;
    if (nextScrollTop !== scrollTop) {
      setScrollTop(nextScrollTop);
      if (containerRef.current) containerRef.current.scrollTop = nextScrollTop;
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const pageSize = Math.floor(LIST_HEIGHT / ROW_HEIGHT);
    const targets: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + pageSize,
      PageUp: active - pageSize,
      Home: 0,
      End: items.length - 1,
    };
    const target = targets[event.key];
    if (typeof target !== 'number') return;
    event.preventDefault();                            // stop the browser scrolling the page as well
    moveTo(target);
  };

  return (
    <div
      ref={containerRef}
      role="listbox"
      aria-label={label}
      tabIndex={0}                                     // one tab stop for the whole list. Focus never leaves this element.
      aria-activedescendant={items.length > 0 ? `${id}-${active}` : undefined}
      onKeyDown={handleKeyDown}
      onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
      style={{ height: LIST_HEIGHT, overflowY: 'auto', border: '1px solid #999', position: 'relative' }}
    >
      <div role="presentation" style={{ height: items.length * ROW_HEIGHT }}>
        {indexes.map(index => (
          <div
            key={index}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            aria-setsize={items.length}                // the real size of the list, not the number of rendered rows
            aria-posinset={index + 1}                  // this row's real position
            onClick={() => setActive(index)}
            style={{
              position: 'absolute',
              top: index * ROW_HEIGHT,
              height: ROW_HEIGHT,
              left: 0,
              right: 0,
              background: index === active ? '#dbeafe' : undefined,
            }}
          >
            {items[index]}
          </div>
        ))}
      </div>
    </div>
  );
}

const PLAYERS = Array.from({ length: 10_000 }, (_, index) => `Player ${index + 1}`);

export default function App() {
  return (
    <main>
      <h1>10,000 players</h1>
      <p>Tab into the list, then use the arrow keys, Page Up, Page Down, Home and End.</p>
      <VirtualListbox items={PLAYERS} label="Players" />
    </main>
  );
}
```

| What breaks | Why | Fix |
|---|---|---|
| Focus is lost while scrolling | The focused row is removed from the DOM | Keep focus on the container and use `aria-activedescendant`, or always render the focused row |
| "Item 3 of 13" is announced | Only rendered rows are counted | `aria-setsize` and `aria-posinset` on every row |
| Arrow keys stop at the edge of the window | The next row does not exist yet | Move an index in state and scroll it into view |
| Home and End do nothing | The first and last rows are not rendered | Handle the keys yourself and jump the scroll position |
| Find-in-page misses rows | The text is not in the DOM | Provide a search or filter field |

**Tricky follow-ups**

- **Roving `tabIndex` instead of `aria-activedescendant`?** It also works: the active row
  has `tabIndex={0}` and real focus. Then that row must never be unmounted, and after a
  jump you have to wait for the new row to render before focusing it.
- **Rows that contain buttons or links.** Tab should move through the controls of the
  active row and then leave the list, not walk through thousands of rows.
- **Tables.** Use `aria-rowcount` on the table and `aria-rowindex` on each row.
- **Rows with different heights.** Measure them (TanStack Virtual, `react-virtuoso`) and
  keep the same accessibility attributes.
- **Is virtualisation always right?** If pagination or "load more" suits the product, it
  gives a simpler and more accessible page.
- **How do you verify it?** Keyboard only, then a real screen reader. Check that it says
  "1 of 10,000", and that focus survives Page Down and End.

The basic virtual list is in [R11](02-react-hooks-state-performance.md).

---

### R37. One widget's API fails on a dashboard of four. Does the page fail, or the widget?

**Say this:** "The widget. Each widget is independent, so one failure should not take the
other three away. I give every widget its own loading, error and data state and its own
Retry button. If one parent loads everything, I use `Promise.allSettled` instead of
`Promise.all`, because `Promise.all` rejects as soon as one request fails. I also wrap
each widget in an error boundary, so a bug while rendering one of them cannot blank the
page. The only time the whole page should fail is when the failed call is one the page
cannot work without, such as the user's session."

```tsx
// File: DashboardWidgets.tsx
import { Component, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

type Loader = () => Promise<string>;
type WidgetConfig = { title: string; load: Loader };
type WidgetState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; value: string };

// Each widget owns its request, so a failure stays inside its own card
function Widget({ title, load }: WidgetConfig) {
  const [state, setState] = useState<WidgetState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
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
  }, [load, attempt]);

  return (
    <>
      {state.status === 'loading' && <p role="status">Loading…</p>}
      {state.status === 'success' && <p>{state.value}</p>}
      {state.status === 'error' && (
        <p role="alert">
          {state.message}{' '}
          <button type="button" onClick={() => setAttempt(count => count + 1)}>
            Retry {title}
          </button>
        </p>
      )}
    </>
  );
}

// Catches an error thrown while rendering one widget, so a bug in it cannot blank the page
export class WidgetBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <p role="alert">This widget could not be displayed.</p> : this.props.children;
  }
}

export function Dashboard({ widgets }: { widgets: WidgetConfig[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
      {widgets.map(widget => (
        <section key={widget.title} aria-label={widget.title} style={{ border: '1px solid #999', padding: 12 }}>
          <h2>{widget.title}</h2>
          <WidgetBoundary>
            <Widget title={widget.title} load={widget.load} />
          </WidgetBoundary>
        </section>
      ))}
    </div>
  );
}

// Fake APIs, defined once so each loader keeps the same identity between renders
const respond = (value: string, ms: number): Loader => () => new Promise(resolve => setTimeout(() => resolve(value), ms));
const loadPlayers = respond('128 players online', 400);
const loadTables = respond('9 tables open', 700);
const loadTournaments = respond('2 tournaments today', 500);
const loadRevenue = respond('Rs 48,200 today', 600);
const loadRevenueFailing: Loader = () =>
  new Promise((_, reject) => setTimeout(() => reject(new Error('Revenue service is down')), 600));

export default function App() {
  const [revenueDown, setRevenueDown] = useState(true);
  const widgets: WidgetConfig[] = [
    { title: 'Players', load: loadPlayers },
    { title: 'Tables', load: loadTables },
    { title: 'Tournaments', load: loadTournaments },
    { title: 'Revenue', load: revenueDown ? loadRevenueFailing : loadRevenue },
  ];
  return (
    <main>
      <h1>Club dashboard</h1>
      <label>
        <input type="checkbox" checked={revenueDown} onChange={event => setRevenueDown(event.target.checked)} /> Revenue API is
        down
      </label>
      <Dashboard widgets={widgets} />
    </main>
  );
}
```

Three widgets show their data while Revenue shows its own error and Retry button. Untick
the box and Revenue recovers by itself.

When one parent loads everything:

```tsx
const results = await Promise.allSettled([getPlayers(), getTables(), getTournaments(), getRevenue()]);

const widgets = results.map((result, index) =>
  result.status === 'fulfilled'
    ? { title: TITLES[index], data: result.value }
    : { title: TITLES[index], error: 'Could not load' },     // the other three are unaffected
);
```

**Tricky follow-ups**

- **Why not `Promise.all`?** It rejects when the first request fails and the three good
  results are thrown away.
- **Why an error boundary as well?** Failed requests end up in state. An error boundary
  catches something different: an exception while rendering, for example when the API
  returns an unexpected shape.
- **When should the whole page fail?** When the failed request is a precondition for
  everything, such as authentication or the id that every widget needs.
- **Does one slow widget hold back the others?** Not with independent loading states. If
  the widgets are behind one Suspense boundary, give each its own boundary.
- **What does the user see in the failed widget?** A short message, a Retry button, and
  if possible the last known value with its time, instead of an empty box.
- **With a query library.** Each widget has its own query, so loading, error and retry
  are already independent.
- **Monitoring.** Report the failed widget to error monitoring. A partly working page
  hides failures from the team unless they are reported.

Related: [A3](03-react-api-and-auth.md) for UI states and [A7](03-react-api-and-auth.md)
for loading several APIs.

---

Next: [Web APIs, backend concepts and production](09-web-apis-and-production.md)
