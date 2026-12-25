# React questions from real interview experiences: API integration and authentication

Back to the [index](README.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- `js` blocks run as they are with `node` (version 18 or newer) or in the browser console.
  They use fake servers, so no network is needed.
- Blocks that start with `// File:` are complete React files for `src/App.tsx` in a
  `react-ts` sandbox.

| # | Question | Repeats |
|---|---|---|
| A1 | How do you fetch data in React? | +4 |
| A2 | Fetch vs Axios, and why a 404 does not reach `catch` | +1 |
| A3 | Loading, error and empty states. No data, timeout, offline | +3 |
| A4 | `anu` then `annu`: stop the old response overwriting the new one | +4 |
| A5 | Request cancellation with `AbortController` | +1 |
| A6 | Preventing unnecessary and duplicate API calls | +2 |
| A7 | Loading several API calls without a waterfall | +2 |
| A8 | Rolling back an optimistic update | +3 |
| A9 | Designing an authentication flow | +2 |
| A10 | Protected routes and unauthenticated users | +1 |
| A11 | Refresh tokens, token expiry, and several requests failing at once | +2 |
| A12 | Role-Based Access Control (RBAC) | +1 |
| A13 | Updating the UI when a role or permission changes | |

---

### [+4] A1. How do you fetch data in React?

**Say this:** "For data a screen needs when it appears, I fetch in `useEffect`, with the
inputs in the dependency array. I keep one state for loading, error and data, check
`response.ok`, and abort the request in the cleanup so an old response cannot overwrite a
new one. For data caused by a user action, like submitting a form, I call the API in the
event handler, not in an effect. In a real project I use a query library such as TanStack
Query, because it adds caching, deduplication, retries and background refetching, and I
do not hand-write the effect. In Next.js I fetch on the server where possible."

```tsx
// File: useFetch.tsx
import { useCallback, useEffect, useState } from 'react';

type FetchState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

export function useFetch<T>(url: string) {
  const [state, setState] = useState<FetchState<T>>({ status: 'loading' });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    async function load() {                                 // the effect itself cannot be async
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
        const data = (await response.json()) as T;
        if (!controller.signal.aborted) setState({ status: 'success', data });
      } catch (error) {
        if (controller.signal.aborted) return;              // the url changed or the component unmounted
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
      }
    }
    void load();

    return () => controller.abort();
  }, [url, reloadCount]);

  const refetch = useCallback(() => setReloadCount(count => count + 1), []);
  return { state, refetch };
}

type Todo = { id: number; title: string; completed: boolean };

export default function App() {
  const [userId, setUserId] = useState(1);
  const { state, refetch } = useFetch<Todo[]>(`https://jsonplaceholder.typicode.com/todos?userId=${userId}&_limit=5`);

  return (
    <main>
      <h1>Todos for user {userId}</h1>
      <button type="button" onClick={() => setUserId(id => id + 1)}>
        Next user
      </button>{' '}
      <button type="button" onClick={refetch}>
        Reload
      </button>
      {state.status === 'loading' && <p role="status">Loading…</p>}
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && state.data.length === 0 && <p>No todos.</p>}
      {state.status === 'success' && (
        <ul>
          {state.data.map(todo => (
            <li key={todo.id}>
              {todo.completed ? 'Done' : 'Open'}: {todo.title}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
```

| When the request happens | Where the code goes |
|---|---|
| The screen appears, or an input such as an id changes | `useEffect`, or a query hook |
| The user clicks or submits | The event handler, or a mutation hook |
| Before the page is sent to the browser (Next.js) | A Server Component or route loader |

**Tricky follow-ups**

- **Why not fetch directly in the component body?** The body runs on every render.
  Fetching there and setting state causes a render, which fetches again: an infinite loop.
- **Why can the effect callback not be `async`?** An async function returns a promise.
  React expects the effect to return nothing or a cleanup function.
- **The request fires twice in development.** StrictMode mounts, cleans up and mounts
  again. With an abort in the cleanup the first request is cancelled. It does not happen
  in production.
- **Do error boundaries catch a failed fetch?** No. They catch errors thrown during
  rendering, not in effects or promises. Put the error in state and render it.
- **What does a query library add?** A cache keyed by request, one shared request for
  many components, retries, refetch on focus and reconnect, and pagination helpers.
- **React 19** adds `use(promise)` with Suspense for reading async data during render.

The table-rendering version with retry is [C3](04-coding-questions.md).

---

### [+1] A2. Fetch vs Axios, and why does a 404 not trigger `catch` with Fetch?

**Say this:** "`fetch` is built into the browser and is low level. Axios is a library
that adds conveniences on top. The biggest difference is errors: the `fetch` promise
rejects only when no response arrives at all, such as when the network is down or the
request is aborted. A 404 or 500 is still a valid HTTP response, so `fetch` resolves and
I have to check `response.ok` myself. Axios rejects for any status outside 200 to 299.
Axios also parses JSON automatically and has interceptors, a timeout option and upload
progress. With `fetch` I write a small wrapper to get the same behaviour."

| | `fetch` | Axios |
|---|---|---|
| Availability | Built into browsers and Node 18+ | A dependency you install |
| HTTP error status (404, 500) | Resolves. Check `response.ok`. | Rejects. Goes to `catch`. |
| JSON response | `await response.json()` | Already parsed in `response.data` |
| JSON request body | `JSON.stringify` and a `Content-Type` header | Pass an object |
| Interceptors | None. Write a wrapper. | Built in, for requests and responses |
| Timeout | `AbortSignal.timeout(ms)` | `timeout` option |
| Cancellation | `AbortController` | `AbortController` |
| Upload progress | Not practical | `onUploadProgress` |
| Shared base URL and headers | Write a wrapper | `axios.create({ baseURL })` |

```js
// A fake server reply, so this runs anywhere: every request gets a 404
const fakeFetch = async () => new Response(JSON.stringify({ message: 'Player not found' }), { status: 404 });

async function withoutCheck() {
  try {
    const response = await fakeFetch('/api/players/99');
    const data = await response.json();
    return `no error thrown, got: ${data.message}`;       // a 404 ends up here
  } catch (error) {
    return `caught: ${error.message}`;
  }
}

async function withCheck() {
  try {
    const response = await fakeFetch('/api/players/99');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);   // turn the bad status into an error
    return await response.json();
  } catch (error) {
    return `caught: ${error.message}`;
  }
}

withoutCheck().then(result => console.log(result));   // no error thrown, got: Player not found
withCheck().then(result => console.log(result));      // caught: HTTP 404
```

A small wrapper that makes `fetch` behave like Axios:

```js
async function request(url, { timeout = 8000, body, headers, ...options } = {}, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    ...options,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),                 // fetch has no timeout of its own
  });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;                       // lets the caller tell 401 from 404 from 500
    throw error;
  }
  return response.status === 204 ? null : response.json();   // 204 has no body to parse
}

const okServer = async () => new Response(JSON.stringify({ id: 7, name: 'Anu' }), { status: 200 });
const brokenServer = async () => new Response('Server exploded', { status: 500 });

request('/api/players/7', {}, okServer).then(player => console.log(player.name));                    // Anu
request('/api/players/7', {}, brokenServer).catch(error => console.log(error.message, error.status));   // HTTP 500 500
```

**Tricky follow-ups**

- **When does `fetch` reject?** Offline, DNS failure, a blocked CORS request, or an
  abort. The first three give a `TypeError`. An abort gives an `AbortError`.
- **`response.json()` throws on an empty body.** A 204, or an HTML error page, is not
  JSON. Check the status or the `Content-Type` first.
- **A response body can be read only once.** Calling `response.json()` twice fails. Use
  `response.clone()` if two places need it.
- **Cookies.** `fetch` sends cookies to another origin only with
  `credentials: 'include'`. In Axios the option is `withCredentials: true`.
- **Reading an Axios error.** `error.response` exists when the server replied with a bad
  status. Only `error.request` exists when no reply came. Neither exists when the request
  could not be set up.
- **Which do you choose?** `fetch` with a small wrapper is enough for most apps and adds
  no dependency. Axios is worth it when the team wants interceptors and progress events
  ready-made.

---

### [+3] A3. Loading, error and empty states. What should the UI do when an API returns no data, times out or goes offline?

**Say this:** "Every request has more outcomes than success, and the user should always
know which one they are in and what they can do next. While loading I show a skeleton or
spinner. For an empty result I say there is nothing yet and offer the next action. For an
error I show a clear message with a Retry button and keep whatever the user typed. I set a
timeout myself, because `fetch` has none, and say the server is slow. When the browser is
offline I show a banner, keep showing the last data I have, and retry when the connection
returns."

| Situation | What the user should see |
|---|---|
| Loading | Skeleton or spinner. On a refetch, keep the old data visible. |
| Success with data | The content |
| Success with no data | "No players yet" and an "Add player" action |
| No results for a filter | "No players match 'anu'" and a way to clear the filter |
| Server error (5xx) | A plain message and Retry. Do not lose the user's input. |
| 401 | Refresh the session or go to login |
| 403 | "You do not have access". Retry will not help. |
| 404 | "Not found", with a way back |
| Timeout | "This is taking too long" and Retry |
| Offline | A banner, cached data if any, and automatic retry when back online |
| One of several calls failed | Show the rest. Only the failed section shows an error. |

```js
// A slow fake server that respects cancellation
const slowServer = (url, { signal }) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(new Response('[]')), 200);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

function toUserMessage(error, isOnline) {
  if (!isOnline) return 'You are offline. Check your connection.';
  if (error.name === 'TimeoutError') return 'The server is taking too long. Please try again.';
  if (error.status === 403) return 'You do not have access to this.';
  if (error.status === 404) return 'We could not find that.';
  return 'Something went wrong. Please try again.';
}

slowServer('/api/players', { signal: AbortSignal.timeout(50) })     // give up after 50ms
  .catch(error => console.log(error.name, '->', toUserMessage(error, true)));
// TimeoutError -> The server is taking too long. Please try again.

console.log(toUserMessage(new Error('Failed to fetch'), false));    // You are offline. Check your connection.
console.log(toUserMessage(Object.assign(new Error('HTTP 403'), { status: 403 }), true));   // You do not have access to this.
```

Knowing whether the browser is online, as a hook:

```tsx
function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function useOnlineStatus() {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);   // last argument: value on the server
}
```

**Tricky follow-ups**

- **Empty is not the same as error.** Returning `[]` from a `catch` hides failures: the
  user sees "No players" when the server is actually down.
- **`navigator.onLine` can lie.** `true` only means a network is connected, not that the
  internet or your API is reachable. A failed request is the real signal.
- **Which errors do you retry automatically?** Network errors, timeouts and 5xx, for safe
  requests such as GET, with an increasing delay. Do not retry 4xx, and do not blindly
  retry a POST that may already have succeeded.
- **Spinner flash.** For fast responses a spinner that appears for 100ms looks like a
  flicker. Show it only after a short delay, or use a skeleton.
- **Accessibility.** Announce loading with `role="status"` and errors with
  `role="alert"`, so screen reader users are told too.
- **Error boundaries** catch rendering errors, not failed requests. Use both.

The complete component with all of these states is [C3](04-coding-questions.md).

---

### [+4] A4. A user types `anu` and then `annu`. The response for `anu` arrives last. How do you stop it overwriting the latest results?

**Say this:** "That is a race condition: responses do not always arrive in the order the
requests were sent. I make sure only the latest request can update state. In the effect I
create an `AbortController` per request and abort it in the cleanup, which runs as soon as
the query changes. I also check the signal before setting state, so even a response that
could not be cancelled is ignored. Debounce reduces how often this happens but does not
prevent it."

```tsx
useEffect(() => {
  const controller = new AbortController();

  searchPlayers(query, controller.signal)
    .then(players => {
      if (!controller.signal.aborted) setPlayers(players);   // only the current request may update state
    })
    .catch(error => {
      if (error.name !== 'AbortError') setError(error.message);
    });

  return () => controller.abort();     // query changed or component unmounted: this request is now outdated
}, [query]);
```

What happens, step by step:

1. The user types `anu`. Effect 1 starts request 1.
2. The user types `annu`. React runs the cleanup of effect 1, which aborts request 1.
   Effect 2 starts request 2.
3. Request 2 responds and its results are shown.
4. If request 1 still resolves late, its signal is already aborted, so it is ignored.

**Tricky follow-ups**

- **Without `AbortController`?** Use a flag: `let ignore = false` in the effect, check
  `if (!ignore)` before `setState`, and set `ignore = true` in the cleanup. The request
  still completes, but its result is dropped.
- **Or a request counter.** Keep `latestId` in a ref, increase it for each request, and
  accept a response only if its id is still the latest.
- **Does a query library handle this?** Yes. The query key includes the search term, so
  each term has its own cache entry and the component shows the entry for the current key.
- **Is this only a search problem?** No. It happens on any screen where an input changes
  quickly: switching tabs, changing a route id, paging through a list.

The full tested component, with debounce, is [C2](04-coding-questions.md).

---

### [+1] A5. How does request cancellation with `AbortController` work?

**Say this:** "I create an `AbortController`, pass its `signal` to `fetch`, and call
`controller.abort()` when the result is no longer needed. The `fetch` promise then rejects
with an error named `AbortError`, which I ignore because it is not a real failure. In
React I abort in the effect cleanup, so a request is cancelled when its inputs change or
the component unmounts. Each request needs its own controller, because a signal that has
been aborted stays aborted."

```js
// A fake server that takes 100ms and respects cancellation
const fakeServer = (url, { signal } = {}) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => resolve(`response for ${url}`), 100);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

const controller = new AbortController();
fakeServer('/api/players?search=anu', { signal: controller.signal })
  .then(result => console.log(result))
  .catch(error => console.log('cancelled:', error.name));     // cancelled: AbortError

controller.abort();                    // the user typed again: this request is no longer needed
controller.signal.aborted;             // true

fakeServer('/api/players?search=annu', { signal: controller.signal })
  .catch(error => console.log('reused controller:', error.name));   // reused controller: AbortError

fakeServer('/api/players?search=annu', { signal: new AbortController().signal })
  .then(result => console.log(result));                        // response for /api/players?search=annu
```

**Tricky follow-ups**

- **Does aborting undo work on the server?** No. It only stops the browser waiting. A
  POST may already have been processed. Cancellation is safe for reads, not a rollback
  for writes.
- **One signal, many requests.** Pass the same signal to several `fetch` calls to cancel
  them together, for example everything a page started.
- **Timeouts.** `AbortSignal.timeout(5000)` aborts by itself after 5 seconds.
  `AbortSignal.any([a, b])` combines a timeout with a manual cancel.
- **Not only for `fetch`.** `addEventListener('scroll', handler, { signal })` removes the
  listener when the signal aborts. Axios accepts `signal` too.
- **Aborting a finished request** does nothing.
- **Why treat `AbortError` differently?** The user did not see a failure. They changed
  the input or left the page. Showing an error message would be wrong.

---

### [+2] A6. How do you prevent unnecessary and duplicate API calls?

Asked as: "How do you prevent unnecessary API calls while typing in a search box?",
"preventing duplicate API calls".

**Say this:** "I look at why the extra calls happen, because each cause has a different
fix. Typing: debounce and require a minimum length. The same data requested by several
components at once: share one in-flight request. The same data requested again a moment
later: cache it for a short time. Double clicks on a submit button: disable it while the
request is pending. Effects that re-run for no reason: fix the dependency array. A query
library handles the sharing and caching for me."

| Cause | Fix |
|---|---|
| A request per keystroke | Debounce, minimum length, cancel the previous request |
| Two components need the same data | Deduplicate in-flight requests, or use a query library |
| The same request repeated soon after | Cache with a freshness time |
| Double click on submit | Disable while pending. Idempotency key on the server. |
| Effect re-runs on every render | Depend on primitives, not objects or functions made during render |
| Refetch on every navigation | Cache, and refetch in the background |
| Polling while the tab is hidden | Pause on `visibilitychange` |
| Fetching data the user never sees | Load on demand: pagination, lazy tabs |

```js
// Share one in-flight request between everyone who asks for the same URL
const inFlight = new Map();
let networkCalls = 0;

const fakeApi = url =>
  new Promise(resolve => {
    networkCalls++;
    setTimeout(() => resolve(`data for ${url}`), 20);
  });

function dedupedFetch(url) {
  if (!inFlight.has(url)) {
    const promise = fakeApi(url).finally(() => inFlight.delete(url));   // forget it once it settles
    inFlight.set(url, promise);
  }
  return inFlight.get(url);
}

Promise.all([dedupedFetch('/players'), dedupedFetch('/players'), dedupedFetch('/players')])
  .then(results => console.log(`${results.length} callers, ${networkCalls} network call`));
// 3 callers, 1 network call
```

**Tricky follow-ups**

- **Two requests in the Network tab in development.** That is StrictMode running effects
  twice. Check a production build before "fixing" it.
- **Unstable dependencies.** `useEffect(() => load(filters), [filters])`, where `filters`
  is an object literal created during render, refetches on every render. Depend on
  `filters.status` and `filters.page`, or memoise the object.
- **Disabling the button is not enough for payments.** The request can be retried by the
  network layer or sent from two tabs. The server should accept an idempotency key and
  ignore repeats.
- **How long should the cache live?** It depends on how fast the data changes. Prices
  need seconds, a list of countries can live for the session.
- **Debounce vs throttle here.** Debounce for search, because you want the final text.
  Throttle for things like saving scroll position, where regular updates matter.

Debounce and throttle implementations: [J7](01-javascript.md) and
[C5](04-coding-questions.md).

---

### [+2] A7. How do you load several API calls without creating a waterfall?

Asked as: "How do you load several API calls without creating a waterfall?", "when to
use Promise.all() or Promise.allSettled()".

**Say this:** "A waterfall is when requests that do not depend on each other run one
after another, so the total time is the sum instead of the slowest one. I start
independent requests together with `Promise.all`, or `Promise.allSettled` if the page can
still show partial results. I keep a request sequential only when it needs data from the
previous one. In React, waterfalls also come from the component tree: a child that fetches
only starts after its parent has finished loading and rendered it. I fix that by starting
the requests higher up, in a route loader, or by prefetching."

```tsx
// Waterfall: three independent requests, one after another
useEffect(() => {
  async function load() {
    const players = await getPlayers();        // 300ms
    const tables = await getTables();          // + 300ms
    const stats = await getStats();            // + 300ms = about 900ms
    setData({ players, tables, stats });
  }
  void load();
}, []);

// Parallel: all three start together, total is the slowest one (about 300ms)
useEffect(() => {
  async function load() {
    const [players, tables, stats] = await Promise.all([getPlayers(), getTables(), getStats()]);
    setData({ players, tables, stats });
  }
  void load();
}, []);

// Independent widgets: one failure should not blank the page
const [players, tables] = await Promise.allSettled([getPlayers(), getTables()]);
if (players.status === 'fulfilled') setPlayers(players.value);
else setPlayersError(players.reason.message);

// A real dependency: this one has to wait
const player = await getPlayer(id);
const club = await getClub(player.clubId);
```

The component-tree waterfall:

```tsx
// PlayerPage shows a spinner until the player arrives. Only then does PlayerGames mount and start its own request.
function PlayerPage({ id }: { id: number }) {
  const player = useQuery({ queryKey: ['player', id], queryFn: () => getPlayer(id) });
  if (player.isPending) return <Spinner />;
  return <PlayerGames playerId={id} />;        // its request starts late, although it only needed the id
}

// Fix: start both at the top, since neither depends on the other
function PlayerPage({ id }: { id: number }) {
  const player = useQuery({ queryKey: ['player', id], queryFn: () => getPlayer(id) });
  const games = useQuery({ queryKey: ['games', id], queryFn: () => getGames(id) });
  // render when ready
}
```

**Tricky follow-ups**

- **How do you spot a waterfall?** In the Network tab's timing column, the bars form a
  staircase instead of starting at the same point.
- **`Promise.all` fails everything if one fails.** Use `allSettled` when partial data is
  useful.
- **Too much parallelism.** Hundreds of requests at once can hit rate limits. Limit the
  concurrency (see the pool in [J4](01-javascript.md)).
- **Can the backend help?** Yes: one endpoint that returns everything the screen needs,
  or GraphQL, removes the round trips entirely.
- **Start even earlier.** Route loaders (React Router), Server Components (Next.js) and
  prefetch on hover start requests before the component renders.
- **Show something sooner.** Render each section as its data arrives, with a Suspense
  boundary or its own loading state, instead of waiting for all of them.

Runnable timing comparison: [J4](01-javascript.md).

---

### [+3] A8. How do you roll back an optimistic update that fails?

**Say this:** "I change the UI immediately, send the request, and if it fails I undo that
one change and tell the user. I undo by applying the opposite change with a functional
state update, not by restoring an old copy of the whole list, so changes made in the
meantime survive. With TanStack Query I save the previous cache in `onMutate`, restore
it in `onError`, and refetch in `onSettled`."

```tsx
const toggleLike = async (post: Post) => {
  const nextLiked = !post.liked;
  applyLike(post.id, nextLiked);              // 1. update the screen now
  try {
    await saveLike(post.id, nextLiked);       // 2. tell the server
  } catch {
    applyLike(post.id, !nextLiked);           // 3. failed: undo just this change
    setError('Could not update. Your change was undone.');
  }
};
```

**Optimistic vs pessimistic updates**

| | Optimistic | Pessimistic |
|---|---|---|
| When the UI changes | Immediately, before the server answers | After the server confirms |
| While waiting | The new state is already shown | A spinner or a disabled button |
| If the request fails | Roll back and tell the user | Show the error. Nothing to undo. |
| Feels | Instant | Slower, and always correct |
| Use for | Likes, toggles, reordering, adding to a cart | Payments, deletes that cannot be undone, anything with a server-side check |

The full tested component, the TanStack Query version and the edge cases are in
[C8](04-coding-questions.md).

---

### [+2] A9. How would you design an authentication flow in React?

**Say this:** "The server owns authentication. The browser sends the credentials once and
receives a short-lived access token and a long-lived refresh token. I keep the refresh
token in an `httpOnly` cookie so JavaScript cannot read it, and the access token in
memory. In React, an auth context holds one of three states: checking, authenticated or
anonymous. On page load it asks the server for the current session and shows a loader
until it knows. Protected routes read that state. The API client attaches the token to
each request, and on a 401 it refreshes once and retries. Logout clears the server
session and the client state."

The flow:

1. **App starts.** State is `checking`. Call the session endpoint. The cookie is sent
   automatically.
2. **No session.** State becomes `anonymous` and the login screen is shown.
3. **Login.** Post the credentials. The server sets the cookie and returns the user.
   State becomes `authenticated`.
4. **Requests.** The API client adds the access token. A 401 triggers one refresh and a
   retry (see A11).
5. **Logout.** Tell the server, clear the state, clear cached data, go to login.

```tsx
// File: AuthFlow.tsx
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

type User = { name: string };
type AuthState =
  | { status: 'checking' }                                  // page just loaded: we do not know yet
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: User };

type AuthApi = {
  getSession: () => Promise<User | null>;                   // GET /api/me. The cookie is sent automatically.
  login: (email: string, password: string) => Promise<User>;   // POST /api/login. The server sets an httpOnly cookie.
  logout: () => Promise<void>;                              // POST /api/logout. The server clears the cookie.
};

// Fake backend so the example runs. The variable stands in for the session cookie.
let sessionUser: User | null = null;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const fakeApi: AuthApi = {
  getSession: async () => {
    await wait(600);
    return sessionUser;
  },
  login: async (email, password) => {
    await wait(600);
    if (password !== 'poker123') throw new Error('Wrong email or password');
    sessionUser = { name: email.split('@')[0] };
    return sessionUser;
  },
  logout: async () => {
    await wait(200);
    sessionUser = null;
  },
};

type AuthContextValue = {
  state: AuthState;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ api = fakeApi, children }: { api?: AuthApi; children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'checking' });

  useEffect(() => {
    let ignore = false;
    api
      .getSession()
      .then(user => {
        if (!ignore) setState(user ? { status: 'authenticated', user } : { status: 'anonymous' });
      })
      .catch(() => {
        if (!ignore) setState({ status: 'anonymous' });
      });
    return () => {
      ignore = true;
    };
  }, [api]);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      login: async (email, password) => {
        const user = await api.login(email, password);       // throws when the credentials are wrong
        setState({ status: 'authenticated', user });
      },
      logout: async () => {
        await api.logout();
        setState({ status: 'anonymous' });
      },
    }),
    [state, api],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

function LoginForm() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setIsSubmitting(true);
    try {
      await login(String(form.get('email')), String(form.get('password')));
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Login failed');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1>Log in</h1>
      <p>Use any email and the password poker123.</p>
      <label htmlFor="email">Email</label> <input id="email" name="email" type="email" required autoComplete="username" />{' '}
      <label htmlFor="password">Password</label>{' '}
      <input id="password" name="password" type="password" required autoComplete="current-password" />{' '}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Logging in…' : 'Log in'}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function Screen() {
  const { state, logout } = useAuth();
  if (state.status === 'checking') return <p role="status">Checking your session…</p>;
  if (state.status === 'anonymous') return <LoginForm />;
  return (
    <section>
      <h1>Welcome, {state.user.name}</h1>
      <button type="button" onClick={() => void logout()}>
        Log out
      </button>
    </section>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Screen />
    </AuthProvider>
  );
}
```

Where to keep tokens:

| Place | Survives refresh | Readable by JavaScript (XSS risk) | Sent automatically (CSRF risk) |
|---|---|---|---|
| Memory (a variable or state) | No | Only while the page runs | No |
| `localStorage` | Yes | Yes, by any script on the page | No |
| `httpOnly` cookie | Yes | No | Yes. Use `SameSite` and a CSRF token. |

**Tricky follow-ups**

- **Why a `checking` state?** On refresh the app does not know yet whether the user is
  logged in. Without it, protected pages redirect to login for a moment and then back.
- **Why not `localStorage` for tokens?** Any script running on the page can read it, so
  one XSS bug or a compromised dependency leaks the token. An `httpOnly` cookie cannot
  be read by JavaScript.
- **Is the frontend check security?** No. Hiding a page is user experience. The server
  must verify the token and the permissions on every request.
- **Logout must clean up.** Clear the auth state, the query cache and any persisted
  state, or the next user on that browser may see the previous user's data.
- **Several tabs.** Use a `BroadcastChannel` or the `storage` event so logging out in one
  tab logs out the rest.
- **Session vs JWT.** A session id is looked up on the server and is easy to revoke. A
  JWT carries its own data and is verified without a lookup, but stays valid until it
  expires, which is why it is kept short-lived and paired with a refresh token.
- **Social or company login.** OAuth 2.0 / OpenID Connect with the authorization code
  flow and PKCE. The app redirects to the provider and never sees the password.

---

### [+1] A10. How do protected routes handle unauthenticated users?

**Say this:** "I wrap protected routes in a guard component that reads the auth state.
While the session is being checked it shows a loader. If there is no user it redirects to
the login page with `replace`, and passes the address the user wanted, so login can send
them back there. If the user is logged in it renders the nested route. This is for user
experience only. The API still rejects requests without a valid token."

```tsx
function ProtectedRoute() {
  const { state } = useAuth();
  const location = useLocation();

  if (state.status === 'checking') return <p role="status">Loading…</p>;       // do not redirect yet
  if (state.status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

// After a successful login
const from = (location.state as { from?: string } | null)?.from ?? '/';
navigate(from, { replace: true });
```

The full tested example with roles is [C9](04-coding-questions.md).

---

### [+2] A11. When should an application use a refresh token, and how do you handle token expiry when several requests fail at once?

**Say this:** "Access tokens are short-lived so that a stolen one is useful only for a
few minutes. A refresh token lets the app get a new access token without making the user
log in again, so I use one whenever sessions should outlast the access token. When a
request returns 401, the API client calls the refresh endpoint, stores the new token and
retries the request once. If five requests fail together, they must not each refresh. The
first one starts the refresh and stores its promise, the others wait for that same
promise, and then all of them retry. If the refresh fails, I clear the session and send
the user to login."

```ts
let refreshPromise: Promise<string> | null = null;

function refreshOnce(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = requestNewToken().finally(() => {
      refreshPromise = null;              // the next expiry starts a new refresh
    });
  }
  return refreshPromise;                  // every caller gets the same promise
}
```

The full tested client, the Axios interceptor version and the edge cases (infinite loops,
token storage, multiple tabs, 401 vs 403) are in [C7](04-coding-questions.md).

---

### [+1] A12. How would you implement Role-Based Access Control (RBAC) in React?

**Say this:** "The server decides what each user may do and sends the role or permissions
with the user. On the client I keep them in the auth context and check them in three
places: a route guard that blocks whole pages, a small component or hook that shows or
hides individual buttons, and the navigation, so users do not see links they cannot open.
I check permissions such as `player:edit` in components and map roles to permissions in
one place, so adding a role does not mean editing components. All of this is user
experience. The server enforces the same rules on every request."

```tsx
const PERMISSIONS: Record<Role, Permission[]> = {
  admin: ['player:read', 'player:edit', 'player:delete'],
  viewer: ['player:read'],
};

function useCan(permission: Permission) {
  const { user } = useAuth();
  return user ? PERMISSIONS[user.role].includes(permission) : false;
}

// Page level
const adminRoutes = (
  <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
    <Route path="/admin" element={<AdminPage />} />
  </Route>
);

// Element level
const deleteButton = (
  <Can permission="player:delete">
    <button type="button">Delete player</button>
  </Can>
);
```

The full tested example is [C9](04-coding-questions.md).

**Tricky follow-ups**

- **Roles or permissions?** Roles are who the user is. Permissions are what they can do.
  Checking permissions keeps components stable when roles change.
- **Hide or disable?** Hide what the user should not know exists. Disable, with a reason,
  what they could request access to.
- **Where do the permissions come from?** Ideally the server sends the list with the
  user, so the mapping is not duplicated in the frontend.
- **Can a user edit the role in DevTools?** Yes, and they will see the admin screen. It
  will be empty, because every API call returns 403. That is why the server check is the
  real one.

---

### A13. How should the UI update when a user's permissions or role changes?

**Say this:** "The permissions live in one place, the auth context or a store, and every
guard reads from there. So when that value changes, the routes, buttons and menus
re-render by themselves. The real question is how the client finds out. I refetch the
current user when the window regains focus and at an interval, I treat a 403 from the API
as a signal to refetch permissions, and where it must be immediate the server pushes the
change over a WebSocket. If the user is on a page they have just lost access to, the
route guard redirects them."

```tsx
// Keep the user and permissions fresh
const { data: user } = useQuery({
  queryKey: ['me'],
  queryFn: getCurrentUser,
  refetchOnWindowFocus: true,              // check again when the user returns to the tab
  refetchInterval: 5 * 60 * 1000,          // and every five minutes
});

// A 403 means our copy of the permissions is out of date
if (response.status === 403) {
  await queryClient.invalidateQueries({ queryKey: ['me'] });
}
```

**Tricky follow-ups**

- **The role is embedded in a JWT.** The old token keeps the old role until it expires.
  Keep the token short-lived and refresh it, or have the server check the role on each
  request instead of trusting the token.
- **The user is halfway through an action they can no longer do.** The request returns
  403. Show a clear message, keep their input if possible, and update the UI.
- **Cached data they should no longer see.** Clear or refetch cached queries when
  permissions shrink.
- **Why not check permissions once at login?** A long session would keep access that an
  admin has already removed.

---

Next: [Coding questions](04-coding-questions.md)
