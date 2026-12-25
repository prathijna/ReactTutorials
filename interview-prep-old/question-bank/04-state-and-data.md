# State Management & Data Fetching — Question Bank

## 1. Redux / Redux Toolkit

**Q: The three principles.**
Single source of truth, state is read-only (changed only by dispatching actions),
changes are made by pure reducers.

**Q: What does `createSlice` give you?**
Auto-generated action creators and types from reducer keys, Immer-powered
"mutating" syntax that produces immutable updates via structural sharing, and
`extraReducers` for responding to external actions/thunks.
Mutate the draft **or** return replacement state, not both. This syntax is safe
inside Immer-backed reducers, not on arbitrary state outside them. Reducers stay
pure: no requests, timers or random/time-dependent side effects. `extraReducers`
does not generate new action creators. The snippet assumes its types, thunk,
adapter and initial state are already defined.

```ts
const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    orderUpdated(state, action: PayloadAction<{ id: string; patch: Partial<Order> }>) {
      const o = state.entities[action.payload.id];
      if (o) Object.assign(o, action.payload.patch);   // Immer draft
    },
  },
  extraReducers: b => {
    b.addCase(fetchOrders.fulfilled, (s, a) => { s.status = 'idle'; adapter.setAll(s, a.payload); })
     .addCase(fetchOrders.rejected, (s, a) => { s.status = 'error'; s.error = a.error.message; });
  },
});
```

**Q: `createAsyncThunk` vs listener middleware vs saga.**
- `createAsyncThunk`: async work with `pending|fulfilled|rejected` actions;
  reducers and caching policy are still yours. Prefer a query library when the
  main problem is fetching/caching server data.
- `createListenerMiddleware`: effects triggered by configured action creators,
  matchers or predicates. Supports `delay`, `condition`, `fork` and cooperative
  cancellation. A take-latest workflow needs explicit wiring such as
  `cancelActiveListeners`; cancellation does not automatically abort every fetch.
- Saga: generators/effects for coordinated async workflows. Compare team
  familiarity and cancellation needs rather than assuming every saga must go.

**Follow-up: catching thunk failures?** `dispatch(myThunk()).unwrap()` returns
the fulfilled payload or throws the rejected value/error. Plain dispatch normally
resolves to the fulfilled/rejected action; it does not reject for a thunk failure.

> The orderbook repo uses listener middleware. Explain a flow you actually
> traced or changed; distinguish existing architecture from work you personally owned.

**Q: `createEntityAdapter`?**
Normalizes collections into `{ ids: [], entities: {} }` with CRUD reducers
(`setAll`, `upsertMany`, `removeOne`) and memoized selectors
(`selectAll`, `selectById`). It manages one collection, not automatic deep
normalization of every nested relationship.

**Q: Why normalize state?**
Avoids duplicating canonical entities and allows direct ID lookup and granular
subscriptions. It does not make a whole immutable update O(1): copying, sorting
IDs and updating related collections can still cost O(n) or more. Store related
entity IDs explicitly where normalization helps.

**Q: Reselect / `createSelector`.**
Memoizes a result from input-selector outputs. Keep input selectors simple and
do transformations in the result function; allocating arrays in inputs defeats
reuse. Default memoizers normally use identity for object/array arguments.
Reselect 5 defaults to `weakMapMemoize`; older versions commonly used a one-entry
cache. A selector factory can isolate per-component caches; choose deliberately.

**Follow-up: selector function identity vs selected result identity?** React-Redux
`useSelector` compares **results** with `===` by default on store updates. A new
inline selector returning the same primitive/reference is not by itself a reason
to re-render after dispatch, though it can cause selector recomputation during a
render. A stable selector returning a fresh array/object can trigger updates on
unrelated actions. Parent renders, local state and context are separate causes.

**Q: Common `useSelector` pitfalls.**
Returning new object/array literals; selecting too much of the tree; doing
expensive work inside the selector. Fixes: select primitives, memoize, or pass
React-Redux's `shallowEqual` as the equality function. Zustand's `useShallow` is a
different library API, not a React-Redux option. Equality checks can suppress a
render without avoiding the selector's expensive calculation.

**Q: When do you *not* need Redux?**
When state is local, or when it's really **server state** — then a cache library
(RTK Query / TanStack Query) may be better than handwritten slices/thunks.
RTK Query itself uses Redux. Redux is useful for shared client state with complex
transitions and traceable actions; its devtools are not a durable business audit log.

---

## 2. Server state: RTK Query / React Query

**Q: Client state vs server state.**
Server state is asynchronous, shared, owned elsewhere, and can go stale. It needs
caching, deduplication, background refetch and invalidation. Libraries manage
these policies; reducers may implement them internally. Avoid keeping a second
unsynchronized copy in a client-state slice unless it is an explicit editing draft.

**Q: Key config knobs.**
Do not mix the two libraries' option names:

| Concern | TanStack Query (React Query) v5 | RTK Query |
|---|---|---|
| Cache identity | `queryKey` including changing query-function inputs | endpoint + serialized query args |
| Freshness/refetch | `staleTime`; stale data is eligible for configured triggers, not an automatic timer fetch | no equivalent `staleTime`; tags, `refetchOnMountOrArgChange` (boolean/age in seconds) and other triggers |
| Unused cache lifetime | `gcTime` (v4: `cacheTime`), milliseconds | `keepUnusedDataFor`, seconds |
| Focus/reconnect | `refetchOnWindowFocus`, `refetchOnReconnect` | `refetchOnFocus`, `refetchOnReconnect`; require `setupListeners` |
| Conditional query | `enabled` or supported `skipToken` usage | `skip` / `skipToken` |
| Select data | `select` | `selectFromResult` (keep returned values stable) |
| Pagination continuity | `placeholderData: keepPreviousData` (v4: `keepPreviousData: true`) | use `data` vs `currentData` intentionally; no same-named pagination option |
| Retry | configurable `retry`; query defaults depend on client/server context | `fetchBaseQuery` has no automatic retries unless wrapped/configured with `retry` |

Freshness is not retention. Manual refetch/invalidation can still refetch fresh
data; `staleTime` is not a lock on requests. Do not use `gcTime` as freshness.
RTK Query caches documents per endpoint/args, not one globally normalized entity
graph across all queries. Include tenant/user/filter/page inputs as appropriate,
and reset sensitive cached data on logout or account changes.

**Q: Optimistic update with rollback (RTK Query).**

```ts
updateOrder: build.mutation<Order, Patch>({
  query: patch => ({ url: `/orders/${patch.id}`, method: 'PATCH', body: patch }),
  async onQueryStarted(patch, { dispatch, queryFulfilled }) {
    const undo = dispatch(api.util.updateQueryData('getOrders', undefined, draft => {
      const o = draft.find(x => x.id === patch.id);
      if (o) Object.assign(o, patch);
    }));
    try { await queryFulfilled; } catch { undo.undo(); }
  },
  invalidatesTags: (r, e, arg) => [{ type: 'Order', id: arg.id }],
})
```
Assumes `getOrders(undefined)` caches an `Order[]`, and `Order` is declared in
`tagTypes`. Patch the exact endpoint/args; this does not update every filtered
or paginated cache entry. With overlapping mutations, undoing an older patch can
overwrite a newer edit; serialize/version edits or invalidate/refetch on failure.
Keep server validation, pending indicators and a visible failure/retry path.

**Q: Cache invalidation strategy.**
RTK Query: queries use `providesTags`, mutations `invalidatesTags`; provide both
entity IDs and a `LIST` tag where collection membership can change. Matching
active queries refetch; unobserved invalidated entries are removed. TanStack
Query instead uses query keys/filters via `queryClient.invalidateQueries`;
active matches normally refetch. Neither library infers your domain relationships.

**Q: How do you prevent request waterfalls?**
Parallelise independent fetches, prefetch on hover/route-intent, hoist data
requirements to route loaders, and avoid "fetch in child after parent resolves"
chains.

**Q: Loading, fetching and request races?** Distinguish the first load without
usable data from a background refresh with cached data; keep stale data visible
when appropriate, with error/empty/retry states. Debounce reduces request count;
abort/ignore stale results prevents old responses replacing newer intent. Handle
pagination, filter changes and authentication changes explicitly. Do not blindly
retry non-idempotent mutations without an idempotency/conflict policy.

---

## 3. Alternatives

| Library | Model | Good for |
|---|---|---|
| Redux Toolkit | single store, actions, middleware | devtools, traceable transitions, complex flows |
| Zustand | hook-based store with selectors | mid-size apps, minimal boilerplate |
| Jotai | atomic, bottom-up | fine-grained independent pieces of state |
| XState | explicit state machines | wizards, complex UI transitions |
| Context + reducer | built-in | small apps, low-frequency state |

Recoil is a historical comparison, not a default new-project recommendation:
its repository is archived. Library choice is not a claim of having used it.

**Q: Zustand vs Redux in one line?**
Zustand gives you selector-based subscriptions with almost no boilerplate but no
standardized action/middleware ecosystem; Redux Toolkit gives structure,
time-travel devtools and middleware at the cost of more ceremony.

---

## 4. Architecture talking points

- **Feature-sliced folders** (`features/orders/{slice,api,components,selectors}`)
  often improve feature cohesion; compare with the team's existing conventions
  rather than declaring type-based folders universally wrong.
- **Keep derived data out of the store** — compute with selectors.
- **Prefer serializable Redux state/actions** (plain objects/arrays/primitives).
  Class instances, Dates and functions complicate replay/persistence; store ISO
  strings for dates. Exceptions need explicit middleware/tooling policies.
- **Mutation-tracking pattern** (present in the orderbook architecture): keep pristine server data
  plus a mutation map of pending edits, so you can diff, undo, highlight dirty
  cells and submit only the delta. Explain only the parts you actually worked on;
  discuss server updates during editing and save conflicts as design trade-offs.
- **Micro-frontend state**: prefer no shared store; communicate via the host
  shell with a narrow versioned contract. For `postMessage`, specify target
  origins and validate incoming origin, source and payload; custom events only
  work across participants sharing the relevant DOM context.

**Q: Where should state live?** Local state for transient component UI, URL for
shareable filters/pagination, context/store for shared client workflows, query
cache for remote data. Persist only what needs to survive reload, with schema
versioning and privacy in mind; do not copy every value into a global store.
