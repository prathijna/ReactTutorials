# 15 — Application architecture, patterns and state

You know the language and the library. This page is about **organizing an app** so it
stays understandable as features, people and data grow.

## 1. Layers of a frontend app

```mermaid
flowchart TB
  UI[UI components<br/>pages, layouts, design-system primitives]
  VM[Feature logic<br/>custom hooks, view models, form logic]
  ST[State<br/>local, global client store, server cache, URL]
  SV[Services<br/>API client, auth, analytics, storage adapters]
  BE[(Backend APIs)]
  UI --> VM --> ST
  VM --> SV
  ST --> SV
  SV --> BE
```

Rule of dependency: **UI depends on logic, logic depends on services; never the
reverse.** A component shouldn't know URLs or token refresh rules; a service shouldn't
import React.

## 2. Folder structure: organize by feature, not by file type

```
src/
  app/                 # bootstrap: providers, router, error boundary, global styles
  features/
    cart/
      components/      # CartDrawer.tsx, CartItem.tsx
      hooks/           # useCart.ts
      api.ts           # cart endpoints
      store.ts         # cart client state
      types.ts
      index.ts         # PUBLIC API — other features import only from here
    checkout/
    catalog/
  shared/
    ui/                # Button, Modal, Input (design system)
    lib/               # apiClient, formatters, date utils
    hooks/             # useDebouncedValue, useMediaQuery
  routes/              # route modules / pages composing features
```

- Features import from `shared/` and from other features' `index.ts` only.
- Enforce boundaries with lint rules (e.g. `eslint-plugin-boundaries`, Nx module
  boundaries) once the team grows.
- **Colocate**: keep tests, styles and hooks next to the code they serve.

## 3. Principles that guide decisions

| Principle | In practice |
|---|---|
| Separation of concerns | Fetching, state, presentation in different places |
| Single source of truth | Each piece of data has one owner; others read or derive |
| **Derive, don't sync** | Compute `total` from `items` during render instead of storing both |
| Unidirectional data flow | Data down via props/selectors, events up via callbacks/actions |
| Composition over configuration | `children`/slots instead of 30 boolean props |
| Make invalid states unrepresentable | Discriminated unions instead of `isLoading && isError` booleans |
| Dependency injection | Pass the API client/store in so tests can use fakes |
| Keep state as local as possible | Lift only when two places truly need it |

```ts
type RemoteData<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: T };  // impossible to have data AND error by accident
```

## 4. Component patterns

| Pattern | Idea | Use when |
|---|---|---|
| Container / presentational | Logic (data, state) separate from pure display | Today usually a **custom hook** + a presentational component |
| **Custom hooks** | Reuse stateful logic | `useDebouncedValue`, `useOnlineStatus`, `useCart` |
| **Compound components** | Parent shares implicit state with children via context | Tabs, Accordion, Select, Menu |
| Render props | Pass a function that renders | Headless libs, virtualization |
| Higher-order component | Function wraps a component | Legacy cross-cutting concerns (auth guards); hooks preferred now |
| Controlled vs uncontrolled | Parent owns value vs component owns value | Forms; libraries support both |
| Headless components | Behavior + a11y without styles | Design systems (Radix, React Aria, Headless UI) |
| Provider | Context exposes services/state to a subtree | Theme, auth, i18n, query client |
| Slots / `children` | Caller injects content | Layouts, cards, modals |

### Compound components

```jsx
const TabsContext = createContext(null);

function Tabs({ defaultValue, children }) {
  const [value, setValue] = useState(defaultValue);
  const ctx = useMemo(() => ({ value, setValue }), [value]);
  return <TabsContext.Provider value={ctx}><div>{children}</div></TabsContext.Provider>;
}

function Tab({ value, children }) {
  const ctx = useContext(TabsContext);
  return (
    <button role="tab" aria-selected={ctx.value === value} onClick={() => ctx.setValue(value)}>
      {children}
    </button>
  );
}

function Panel({ value, children }) {
  const ctx = useContext(TabsContext);
  return ctx.value === value ? <div role="tabpanel">{children}</div> : null;
}

Tabs.Tab = Tab;
Tabs.Panel = Panel;

// Usage reads like HTML, and the caller controls layout
<Tabs defaultValue="details">
  <Tabs.Tab value="details">Details</Tabs.Tab>
  <Tabs.Tab value="reviews">Reviews</Tabs.Tab>
  <Tabs.Panel value="details">…</Tabs.Panel>
  <Tabs.Panel value="reviews">…</Tabs.Panel>
</Tabs>
```

(Full ARIA tabs also need `aria-controls`, roving focus and arrow-key handling.)

### Custom hook

```jsx
function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
```

## 5. Classic design patterns, frontend edition

| Pattern | Problem it solves | Frontend example |
|---|---|---|
| Module | Encapsulation, private scope | ES modules; one `apiClient.ts` |
| Singleton | One shared instance | Query client, WebSocket connection, logger (ES module cache gives you this) |
| Factory | Create objects without exposing construction | `createApiClient({ baseUrl })`, `createStore()` |
| **Observer / Pub-Sub** | Notify many listeners of changes | DOM events, stores, `EventEmitter`, RxJS |
| Mediator | Components talk via a hub, not directly | Event bus in a micro-frontend shell, form orchestrator |
| **Strategy** | Swap algorithms at runtime | Payment methods, sorting, validation rules lookup map |
| **Adapter** | Convert one interface to another | Map API DTOs to UI models; wrap a 3rd-party SDK |
| Facade | Simple API over complex subsystems | `analytics.track()` hiding three vendors |
| Proxy | Intercept access | Vue reactivity, Immer, caching layer, `Proxy` validation |
| Decorator | Add behavior without changing the original | HOCs, `withRetry(fetchFn)`, logging wrappers |
| Command | Encapsulate actions as objects | Redux actions, undo/redo stacks |

```ts
// Adapter: the UI never sees the raw backend shape
type ProductDto = { prod_id: string; prod_nm: string; price_minor: number };
type Product = { id: string; name: string; price: number };

const toProduct = (dto: ProductDto): Product => ({
  id: dto.prod_id,
  name: dto.prod_nm,
  price: dto.price_minor / 100,
});
```

## 6. State: categories and where each belongs

| Category | Examples | Best home |
|---|---|---|
| Local UI | Input text, open/closed, hover | `useState` / `useReducer` in the component |
| Shared UI | Theme, sidebar, toasts, modals | Context (rarely changing) or a small store |
| **Server state** (remote cache) | Products, profile, orders | **TanStack Query / RTK Query / SWR / Apollo** — not Redux by hand |
| **URL state** | Filters, search, page, selected tab, item ID | Router search params / path params |
| Form state | Field values, validation, dirty/touched | Native forms, React Hook Form |
| Global client state | Cart before checkout, wizard progress, auth session info, feature flags | Zustand / Redux Toolkit / Jotai |
| Persistent | Drafts, preferences | Store + `localStorage`/IndexedDB sync |
| Derived | Totals, filtered lists, counts | Compute in render or memoized selectors — **don't store** |

```mermaid
flowchart TD
  Q1{Does it come from the server?} -- yes --> S[Server-state library<br/>TanStack Query]
  Q1 -- no --> Q2{Should it survive refresh/share via link?}
  Q2 -- yes --> U[URL search params]
  Q2 -- no --> Q3{Can it be computed from other state?}
  Q3 -- yes --> D[Derive during render]
  Q3 -- no --> Q4{Used by one component subtree?}
  Q4 -- yes --> L[Local state, lift if needed]
  Q4 -- no --> Q5{Changes often?}
  Q5 -- rarely --> C[Context]
  Q5 -- often --> G[Global store: Zustand/Redux]
```

Most "we need Redux" problems disappear once server state goes into a query library
and filters go into the URL.

## 7. Central state: the Flux / Redux model

```mermaid
flowchart LR
  V[View] -- dispatch action --> A[Action<br/>type + payload]
  A --> R[Reducer<br/>pure: state, action → new state]
  R --> S[(Store<br/>single source of truth)]
  S -- subscribe / select --> V
  M[Middleware<br/>async, logging] -.-> R
```

Principles: one store, state is read-only, changes happen only by dispatching actions
handled by **pure reducers**. Benefits: predictable updates, time-travel debugging,
easy testing. Cost: boilerplate (mostly removed by Redux Toolkit).

### Build a store from scratch (what Redux/Zustand do inside)

```js
function createStore(reducer, initialState) {
  let state = initialState;
  const listeners = new Set();
  return {
    getState: () => state,
    dispatch(action) {
      state = reducer(state, action);
      listeners.forEach(listener => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// React binding: re-render only when the selected slice changes
function useStore(store, selector) {
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}
// The selector must return a stable value (primitive or existing reference);
// returning a new object each time causes endless re-renders.

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'added':
      return { ...state, items: [...state.items, action.item] };
    case 'removed':
      return { ...state, items: state.items.filter(i => i.id !== action.id) };
    default:
      return state;
  }
};
const store = createStore(cartReducer, { items: [] });

function CartBadge() {
  const count = useStore(store, s => s.items.length);
  return <span aria-label={`${count} items in cart`}>{count}</span>;
}
```

### Redux Toolkit

```js
const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, action) {
      state.items.push(action.payload);           // Immer turns this into an immutable update
    },
    removed(state, action) {
      state.items = state.items.filter(i => i.id !== action.payload);
    },
  },
});

export const { added, removed } = cartSlice.actions;
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });

// In a component
const count = useSelector(state => state.cart.items.length);
const dispatch = useDispatch();
dispatch(added(product));
```

### Zustand (minimal API, no provider)

```js
const useCart = create(set => ({
  items: [],
  add: item => set(state => ({ items: [...state.items, item] })),
  clear: () => set({ items: [] }),
}));

const count = useCart(state => state.items.length);   // subscribes to this slice only
```

### Server state with TanStack Query

```jsx
function Products({ category }) {
  const { data, isPending, error } = useQuery({
    queryKey: ['products', { category }],              // cache key; refetches when it changes
    queryFn: ({ signal }) => api.getProducts(category, { signal }),
    staleTime: 60_000,
  });
  // ...
}

const queryClient = useQueryClient();
const save = useMutation({
  mutationFn: api.updateProduct,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
});
```

It gives caching, deduplication, background refresh (stale-while-revalidate),
retries, pagination and optimistic updates out of the box.

### Choosing

| Tool | Strength | Watch out |
|---|---|---|
| `useState`/`useReducer` + props | Simple, explicit | Prop drilling across many levels |
| Context | Built in, good for rarely-changing values | Every consumer re-renders on value change — split contexts, memoize value |
| Redux Toolkit | Structure, devtools, middleware, large teams | More concepts |
| Zustand | Tiny, selector-based, no provider | Less structure — agree conventions |
| Jotai / Recoil-style atoms | Fine-grained, bottom-up | Many atoms to organize |
| TanStack Query / RTK Query | Server cache done right | Not for pure client state |

## 8. How one part of the app talks to another

| Relationship | Mechanism |
|---|---|
| Parent → child | Props |
| Child → parent | Callback props (`onChange`) |
| Siblings | Lift state to the common parent |
| Deep subtree | Context (or composition: pass elements as `children`) |
| Unrelated features | Shared store, or an event bus for fire-and-forget notifications |
| Anything ↔ shareable/bookmarkable | URL (search params) |
| Server data in many places | Query cache (same `queryKey` = same data everywhere) |
| Across tabs | `BroadcastChannel`, `storage` event |
| Across micro-frontends | Custom events, small shared contracts ([page 18](18-monolith-and-micro-frontends.md)) |
| Iframes / workers | `postMessage` |

```ts
// Typed event bus for decoupled notifications
type Events = {
  'cart:added': { productId: string; qty: number };
  'auth:logout': undefined;
};

function createEventBus<E extends Record<string, unknown>>() {
  const target = new EventTarget();
  return {
    emit<K extends keyof E & string>(type: K, detail: E[K]) {
      target.dispatchEvent(new CustomEvent(type, { detail }));
    },
    on<K extends keyof E & string>(type: K, handler: (detail: E[K]) => void) {
      const listener = (e: Event) => handler((e as CustomEvent<E[K]>).detail);
      target.addEventListener(type, listener);
      return () => target.removeEventListener(type, listener);
    },
  };
}

export const bus = createEventBus<Events>();
bus.on('cart:added', ({ productId }) => showToast(`Added ${productId}`));
bus.emit('cart:added', { productId: 'p1', qty: 1 });
```

Use events for **notifications** ("something happened"), not as a replacement for
shared state that components must read on mount.

## 9. Error handling architecture

- **Error boundaries** at app, route and risky-widget level so one broken widget
  doesn't blank the page.
- **Normalize API errors** in the API client into one shape (`{ status, code, message }`).
- **Every async view has four states**: loading, empty, error (with retry), success.
- **Global handlers**: `window.onerror`, `unhandledrejection` → monitoring (Sentry).
- **User-facing messages** are friendly; technical details go to logs.

## 10. Putting it together — example: e-commerce app

```mermaid
flowchart TB
  subgraph App shell
    R[Router] --> L[Layout: header, cart badge, toasts]
  end
  R --> CAT[Catalog route<br/>filters in URL, products via useQuery]
  R --> PDP[Product route<br/>product via useQuery, add to cart]
  R --> CHK[Checkout route<br/>React Hook Form, payment strategy]
  PDP -- add --> CS[(Cart store: Zustand<br/>persisted to localStorage)]
  L -- reads count --> CS
  CHK -- reads items --> CS
  CAT & PDP & CHK --> API[apiClient: auth header, refresh, error normalization]
  API --> BE[(REST / GraphQL)]
```

## 11. Interview checks

1. How do you structure folders in a large React app? Why feature-based?
2. Name four kinds of state and where each should live.
3. What is "derive, don't sync"? Give an example of redundant state.
4. When is Context enough, and when do you need a store?
5. Explain the Redux data flow. Build a minimal store with `subscribe`.
6. Why use a server-state library instead of putting API data in Redux?
7. Explain compound components with an example.
8. Name five design patterns and where they appear in frontend code.
9. How do unrelated parts of an app communicate? When is an event bus a bad idea?
10. How do you prevent one failing widget from crashing the page?

Previous: [14 — From vanilla JS to React](14-from-vanilla-to-react.md) · Next: [16 — SPA, MPA, routing and rendering](16-spa-mpa-routing-and-rendering.md)
