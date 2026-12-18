# 05 — useFetch (60-minute core)

**First slice:** one GET request with loading/success/error UI in an existing
sandbox. Then handle identity changes and cancellation. The
[starter](useFetch.starter.ts) contains types, initialization, and a reducer;
its effect is **intentionally empty**. It is not a production-grade hook.

## Core

- Return data/error/status/refetch; support null URL and skip. Null/skip resets
  to idle and cancels obsolete work. Refetch while skipped must not send a request.
- Each hook instance owns its request/controller. Abort on cleanup and guard
  commits using request identity/aliveness, including when a transport ignores abort.
- Throw on non-OK HTTP responses; fetch does not reject merely because of a 404.
  Show real errors, suppress lifecycle cancellation, and make refetch start a new
  attempt even when the URL is unchanged. Core callers do not dedupe or cache.
- Keep effect dependencies truthful: URL, skip, canonical header values,
  credentials, auth scope, selector (if enabled), and reload token. Hiding skip
  or headers in an options ref breaks reactivity. A fresh equivalent header object
  should not refetch forever; the starter canonicalizes via Headers and sorting.
- Default credentials are same-origin. Changing login identity may not change
  URL, headers, or credentials mode: explicitly change `authScope` on session
  transitions so old work cannot commit under a new user. Do not use a secret as
  the scope identifier. Do not log header-derived keys containing credentials.

## Optional typed initialData/select slice

The scaffold already supplies safe initialization so there is no double cast to
build upon. `initialData` is **raw T**, used on mount only, and goes through select
when provided. A different selected type S requires a selector via an overload;
`useFetch<Raw, Selected>(url, {})` must not typecheck. Undefined means no initial
data. A selector exception becomes an error state, not a network-retry reason.

Once implemented, apply the same selector to network/cache results. Cache raw
data, not one subscriber's selected shape. Memoize a selector or define it outside
the component with this starter's dependency model; a new inline function on each
render would restart the request. A more advanced implementation can separate
fetching from selection so selector changes recompute without refetching.

## Stretch (choose one, not all)

- **Backoff:** bounded retries for network/5xx failures, not 4xx, cancellation,
  JSON parse errors, or selector errors. Abort both fetch and backoff timers.
- **Previous data:** explicitly model refreshing and error-with-data states.
  Clear data on principal/auth changes even if keeping previous data for pagination.
- **Cache:** freshness/eviction and refetch bypass. URL alone is insufficient:
  identity includes method (GET here), URL, representation-affecting headers,
  credentials mode, and principal/session scope. Invalidate on login/logout and
  never share authenticated data across scopes. Cookie changes are not observable
  from credentials mode alone; use session integration or disable shared caching.
- **Dedupe:** share only truly identical raw requests. Use an entry containing
  promise, controller, subscriber set/count, and settled state—not just a Promise.
  Subscriber cleanup detaches and ignores its result; it must **not** abort work
  still needed by others. Abort only when the last subscriber leaves (or document
  a deliberate keep-alive policy). Remove map entries only if they are still that
  same entry; an old finally must not delete a replacement. Define refetch ownership
  without canceling another caller's work. Test StrictMode detach/reattach.

## State design / final notes

`useReducer` centralizes transitions; it does **not automatically make impossible
states unrepresentable**. That requires a discriminated union and transitions
that uphold its invariants. The provided core union excludes success without data
and error without an Error; adding previous data requires designing new variants.
TypeScript generics also do not validate server JSON at runtime. Discuss runtime
validation and TanStack Query/RTK Query rather than promising production readiness.

- [ ] URL A → B: A cannot win even with an abort-ignoring mock.
- [ ] skip true → false fetches; false → true cancels/resets; refetch is skip-aware.
- [ ] Changed headers/credentials/authScope invalidate; equivalent headers do not loop.
- [ ] Unmount/replay aborts old work without blocking a new lifecycle.
- [ ] 404 is an HTTP error; manual Retry starts another request.
- [ ] Raw initialData passes through select; selected output has the correct type.
- [ ] Stretch: two identical subscribers share one request; unmounting one does
      not abort the other, while removing the last releases owned resources.
- [ ] Stretch: different authorization/session scopes never share cached data or work.