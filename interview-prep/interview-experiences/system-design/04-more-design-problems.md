# More system design problems

Back to the [system design index](README.md) or the [main index](../README.md).

These came from two later write-ups. Each answer follows the structure in
[D1](01-how-to-answer-and-news-feed.md): requirements first, then the design, the hard
part, edge cases and trade-offs. `js` blocks run as they are with `node` (version 18 or
newer) or in the browser console.

| # | Question | Repeats |
|---|---|---|
| D20 | Design a real-time collaborative text editor, like Google Docs | |
| D21 | Design a rate limiter for API calls in a single-page app | |
| D22 | Design a pagination system for infinite scrolling | +1 |
| D23 | Design a client-side state management system like Redux Toolkit | |
| D24 | Design an authentication flow with social login (OAuth, JWT) | |
| D25 | Design a real-time leaderboard for a gaming platform with millions of players | |
| D26 | Plan the migration of a legacy frontend codebase to a modern framework | |
| D27 | Design an e-commerce frontend for 1M+ users: scalability, routing, authentication, caching, performance | |

---

### D20. Design a real-time collaborative text editor, like Google Docs

**Say this (the short version):** "Each user edits a local copy, so typing is always
instant, and every change is sent to the server as a small operation over a WebSocket.
The server orders the operations and sends them to the other users. The hard part is
that two people can edit the same place at the same time, so plain 'last write wins' or
'send the whole document' does not work. The operations have to be merged so that
everyone ends up with the same text. There are two established ways: operational
transformation, where a central server adjusts each operation against the ones that
arrived before it, and CRDTs, where the data structure itself guarantees that changes
merge in any order. I would not write either myself. I would use an editor framework and
a proven sync library, and spend my effort on presence, offline behaviour, reconnection
and performance."

#### Requirements

**Questions to ask**

- How many people edit one document at the same time: five, or five hundred?
- Plain text or rich text (bold, tables, images, comments)?
- Must it work offline and sync later?
- Do users see each other's cursors and selections?
- Version history and undo? Permissions (view, comment, edit)?

**Assumed here:** rich text, up to a few dozen simultaneous editors, live cursors, short
offline periods, version history.

#### Architecture

```mermaid
flowchart LR
  subgraph Browser
    Editor[Editor view] --> Model[Local document model]
    Model -->|local change, applied at once| Queue[Outgoing operations]
    Incoming[Incoming operations] -->|merged| Model
    Presence[Cursors and selections] --> Editor
  end
  Queue -->|WebSocket| Server[Collaboration server]
  Server -->|ordered operations| Incoming
  Server -->|presence, throttled| Presence
  Server --> Store[(Snapshots and operation log)]
```

| Part | Job |
|---|---|
| Editor view | Renders the document and turns key presses into operations. Built on an editor framework, not raw `contenteditable`. |
| Local document model | The user's copy. Local changes are applied immediately (an optimistic update). |
| Outgoing queue | Operations not yet confirmed by the server. Kept while offline. |
| Collaboration server | Authenticates, orders operations, broadcasts them, stores them |
| Presence | Cursor positions, selections, who is online. Temporary, never saved in the document. |
| Storage | A snapshot of the document every so often, plus the operations since, for loading and history |

#### The hard part: concurrent edits

```js
const insert = (text, op) => text.slice(0, op.pos) + op.char + text.slice(op.pos);

// Two users start from the same text and type at the same moment
const base = 'cat';
const anu = { pos: 0, char: 'A', user: 'anu' };      // types "A" at the start
const ravi = { pos: 3, char: '!', user: 'ravi' };    // types "!" at the end

// Naive: apply the other user's operation exactly as it was sent
insert(insert(base, anu), ravi);                     // 'Aca!t'   (Anu's screen: the "!" lands in the wrong place)
insert(insert(base, ravi), anu);                     // 'Acat!'   (Ravi's screen: the two documents now differ)

// Operational transformation: shift an incoming operation past anything already inserted before it
function transform(op, appliedFirst) {
  const shift = appliedFirst.pos < op.pos || (appliedFirst.pos === op.pos && appliedFirst.user < op.user);
  return shift ? { ...op, pos: op.pos + 1 } : op;
}
insert(insert(base, anu), transform(ravi, anu));     // 'Acat!'
insert(insert(base, ravi), transform(anu, ravi));    // 'Acat!'   (both screens agree)
```

| | Operational transformation (OT) | CRDT |
|---|---|---|
| Idea | Adjust each operation against the concurrent ones before applying it | Every character has a unique id and position, so changes merge in any order |
| Needs a central server | Yes, to decide the order | No. Works peer to peer and offline. |
| Offline editing | Harder | Natural |
| Cost | Complex transform rules for every pair of operation types | More memory per character, larger documents |
| Used by | Google Docs | Yjs, Automerge, and tools built on them |
| When I would choose it | A central server always exists, and documents are huge | Offline-first, or I want a ready-made library |

#### State

| State | Where | Notes |
|---|---|---|
| Document content | The sync library's document, bound to the editor | Not React state: it changes on every keystroke |
| Unsent operations | A queue in memory, persisted to IndexedDB for offline | Sent again after reconnecting |
| Presence | A separate, throttled channel | Lost on disconnect, which is correct |
| Connection status, "saved" indicator | A small store | Shown in the toolbar |
| Undo history | Per user | Undo must reverse only my own changes |

#### Performance and edge cases

| Problem | Handling |
|---|---|
| Many remote changes per second | Apply them in a batch once per frame, not one render each |
| A very large document | Render only the visible part, load the rest on demand |
| Cursor updates flood the network | Throttle to a few per second, and send positions relative to the content so they survive edits |
| The connection drops | Keep editing locally, queue operations, reconnect with backoff, then sync |
| An operation is delivered twice | Every operation has a unique id, and duplicates are ignored |
| Two users format the same word differently | A defined rule decides, the same on every client |
| A user loses edit permission while typing | The server rejects the operation, and the editor becomes read-only |
| Loading a document with years of history | Load the latest snapshot plus the operations after it |

- **Accessibility:** a real editable region with the right role, announcements for
  "Anu joined" kept polite and infrequent, and remote cursors that do not steal focus.
- **Security:** the server checks permissions on every operation. Content is sanitised
  before it is rendered.

**Tricky follow-ups**

- **Why not send the whole document on every change?** It is large, and two users saving
  at the same time would overwrite each other.
- **Why not lock the paragraph being edited?** It is simple and it works for a few users,
  but it is not the Google Docs experience. It is a fair first version to offer.
- **How does undo work with other people's changes in between?** Undo creates a new
  operation that reverses mine, transformed against everything that came after.
- **What would you build yourself, and what would you take from a library?** I would take
  the merge algorithm and the editor core, and build the product around them.
- **How do you test it?** Replay recorded sessions with random delays and reordering, and
  assert that every client ends with the same document.

Related: conflicts across devices in [D4](02-design-problems.md).

---

### D21. Design a rate limiter for API calls in a single-page app

**Say this:** "First, what it is for. A limiter in the browser cannot protect the server,
because anyone can bypass it. The server enforces the real limit and answers 429. The
client-side limiter exists so that my own app stays inside that limit: it avoids 429s,
avoids flooding the API from a burst of UI activity, and keeps the app usable when a
quota is tight. I would put it in one place, the API client, as a queue in front of
`fetch`. Requests take a token when one is available, otherwise they wait. On top of
that it limits how many run at once, lets user actions jump ahead of background work,
removes duplicate requests, and reacts to a 429 by pausing for the time in `Retry-After`."

**Requirements to confirm**

- What is the limit: per second, per minute, per endpoint, per user?
- What happens to requests over the limit: wait, or fail fast?
- Are some requests more important than others?

**Design**

```mermaid
flowchart LR
  UI[Components and hooks] --> Client[API client]
  Client --> Dedupe[Deduplicate identical requests]
  Dedupe --> Queue[Priority queue]
  Queue --> Bucket{Token available?}
  Bucket -->|yes| Fetch[fetch]
  Bucket -->|no| Wait[Wait for the next refill]
  Wait --> Bucket
  Fetch -->|429 with Retry-After| Pause[Pause the queue, then retry]
  Pause --> Queue
```

| Algorithm | How it works | Notes |
|---|---|---|
| Fixed window | N requests per interval, counter resets at each boundary | Simple. Allows a burst at the edge of two windows. |
| Sliding window | Counts requests in the last interval, measured from now | Smoother, needs timestamps |
| Token bucket | Tokens refill at a steady rate, each request spends one | Allows short bursts up to the bucket size |
| Leaky bucket | Requests leave the queue at a fixed rate | Smoothest output, no bursts |
| Concurrency limit | At most N requests in flight | Protects the browser and the server from parallel floods |

A working limiter with a queue (fixed window):

```js
function createRateLimiter({ limit, intervalMs }) {
  const queue = [];
  let tokens = limit;
  let timer = null;

  function drain() {
    while (tokens > 0 && queue.length > 0) {
      tokens--;
      const { task, resolve, reject } = queue.shift();
      task().then(resolve, reject);                 // run it and pass the result to the caller
    }
    if (tokens < limit && timer === null) {
      timer = setTimeout(() => {                    // the next window: refill and carry on
        timer = null;
        tokens = limit;
        drain();
      }, intervalMs);
    }
  }

  return task =>
    new Promise((resolve, reject) => {
      queue.push({ task, resolve, reject });
      drain();
    });
}

// At most 2 calls per 50ms
const limited = createRateLimiter({ limit: 2, intervalMs: 50 });
const startedAt = Date.now();
const windows = [];

const callApi = id =>
  limited(async () => {
    windows.push(Math.round((Date.now() - startedAt) / 50));   // which 50ms window this call started in
    return `result ${id}`;
  });

Promise.all([1, 2, 3, 4, 5].map(callApi)).then(results => console.log(windows, results.length));
// [0, 0, 1, 1, 2] 5
```

Five calls were made together. Two ran at once, two in the next window, and one in the
third. Every caller still received its result.

**What a production version adds**

| Concern | Approach |
|---|---|
| Reduce demand first | Debounce typing, cache responses, deduplicate identical requests in flight |
| Priority | Two queues: user-initiated requests go before background refreshes |
| Cancellation | A queued request whose caller has gone (route change) is removed with an `AbortSignal` |
| 429 from the server | Pause the whole queue for `Retry-After`, then retry with backoff and jitter |
| Limits per endpoint | One bucket per endpoint group |
| Several tabs | Each tab has its own limiter, so the total can exceed the limit. Share the count through a `BroadcastChannel`, or let one leader tab make the calls. |
| Queue grows without end | Cap its length and fail fast with a clear error when it is full |
| Visibility | Count queued and rejected requests, and report them to monitoring |

**Tricky follow-ups**

- **Is this security?** No. It is politeness and stability. The server must still
  enforce its own limit.
- **Token bucket or fixed window?** Token bucket if short bursts are acceptable, for
  example loading a page that needs six calls. Fixed window is the simplest to explain.
- **Rate limit vs debounce vs throttle.** Debounce and throttle reduce how often one
  action fires. A rate limiter controls the total across the whole app.
- **A request waits in the queue for ten seconds.** The UI needs a timeout and a message.
  A queue hides the problem unless you show it.
- **How do you test it?** Fake timers: issue a burst and assert how many requests start
  in each interval.

Related: retries after a reconnect in [W12](../09-web-apis-and-production.md), and
duplicate requests in [A6](../03-react-api-and-auth.md).

---

### [+1] D22. Design a pagination system for infinite scrolling

**Say this:** "I design it from the API contract outwards. The API uses cursor
pagination: each response returns the items and a cursor for the next page, so the list
stays correct while new items are being added. On the client, the pages live in a query
cache as an infinite list. A sentinel element near the end, watched with an
`IntersectionObserver`, requests the next page shortly before the user gets there. Then I
handle everything around that: duplicates, errors on one page, the end of the list,
resetting when the filters change, memory after a long session, and getting the user back
to the same position after they open an item and come back."

**The API contract**

| | Offset (`?page=3` or `?offset=40`) | Cursor (`?after=<id>`) |
|---|---|---|
| New items arrive while scrolling | Pages shift: duplicates and gaps | Stable |
| Deep pages | Slow: the database skips all earlier rows | Fast: it seeks straight to the cursor |
| Jump to page 50 | Yes | No |
| Use for | Small, stable lists with page numbers | Feeds and anything that changes |

```js
let posts = [5, 4, 3, 2, 1].map(id => ({ id }));     // newest first

const byOffset = (offset, limit) => posts.slice(offset, offset + limit).map(post => post.id);
const byCursor = (after, limit) =>
  posts.filter(post => after === null || post.id < after).slice(0, limit).map(post => post.id);

byOffset(0, 2);                          // [5, 4]
byCursor(null, 2);                       // [5, 4]

posts = [{ id: 6 }, ...posts];           // a new post arrives while the user is reading

byOffset(2, 2);                          // [4, 3]   (4 is shown a second time)
byCursor(4, 2);                          // [3, 2]   (continues exactly after the last item seen)
```

The response shape:

```ts
type Page<T> = {
  items: T[];
  nextCursor: string | null;     // null means the end of the list
};
```

**Client design**

| Concern | Decision |
|---|---|
| Trigger | A sentinel element and `IntersectionObserver`, with a margin so loading starts early |
| State | An array of pages in a query cache, keyed by the filters and sort |
| One request at a time | A guard so two triggers cannot load the same page twice |
| Filters or sort change | A new key, so the list starts again from the first page. The old request is cancelled. |
| Duplicates | Deduplicate by id when flattening the pages |
| Page size | Fixed, or chosen from the viewport height so the first page fills the screen |
| Errors | The loaded pages stay. Retry appears at the end. |
| End of list | `nextCursor` is `null`: stop observing and show "end of list" |
| Memory | Keep a limited number of pages and virtualise the rows |
| Coming back from a detail page | Restore the cached pages and the scroll position |
| Accessibility and SEO | A "Load more" button as a fallback, and real paginated URLs for crawlers |

**Tricky follow-ups**

- **What makes it "dynamic"?** The page size and the prefetch distance can adapt: a
  larger page on a tall screen or fast connection, a smaller one on a slow one.
- **The first page does not fill the screen.** The sentinel is still visible, so the next
  page must load without a scroll event. Re-check after each page arrives.
- **A response for the old filter arrives after the filter changed.** Cancel it, and key
  the cache by the filter so it cannot land in the new list.
- **Items are deleted while the user scrolls.** With a cursor nothing shifts. Remove the
  item from the cached pages when you learn about it.
- **Scrolling in both directions** (a chat that opens in the middle). Keep a cursor for
  each end, and adjust the scroll position when items are added above.
- **The user wants to reach the footer.** Infinite scroll keeps moving it away. Use
  "Load more" after a few automatic pages, or move the footer content elsewhere.

A tested implementation is in [C4](../04-coding-questions.md), and it is used in the news
feed design in [D2](01-how-to-answer-and-news-feed.md).

---

### D23. Design a client-side state management system like Redux Toolkit

**Say this:** "I start from what such a library must guarantee: one place that holds the
state, changes that are predictable and traceable, and components that re-render only
when the part they read has changed. That gives a small core. A store holds the state and
exposes `getState`, `dispatch` and `subscribe`. State is never mutated: a reducer, a pure
function, takes the current state and an action and returns the next state. Slices group
a piece of state with its reducers and generate the action creators. Middleware wraps
`dispatch` for async work and logging. The React binding subscribes with a selector, so a
component re-renders only when its selected value changes. Redux Toolkit adds
conveniences on top: Immer so reducers can be written as if they mutate, DevTools, async
thunks and a data-fetching layer."

**Requirements**

| Requirement | Design answer |
|---|---|
| A single source of truth | One store object outside the component tree |
| Predictable updates | Actions describe what happened. Pure reducers compute the next state. |
| Cheap change detection | Immutable updates: a changed branch gets a new reference, the rest keep theirs |
| Minimal re-renders | Subscriptions with selectors, compared by reference |
| Async work and side effects | Middleware around `dispatch` |
| Less boilerplate | `createSlice` generates action types and creators |
| Debugging | Every change is an action, so it can be logged, replayed and inspected |

A working core in about forty lines:

```js
function createStore(reducer, middlewares = []) {
  let state = reducer(undefined, { type: '@@init' });
  const listeners = new Set();

  const store = {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);          // the unsubscribe function
    },
    dispatch(action) {
      const next = reducer(state, action);
      if (next !== state) {                              // notify only when something really changed
        state = next;
        listeners.forEach(listener => listener());
      }
      return action;
    },
  };
  // Each middleware wraps dispatch. The first in the list runs first.
  store.dispatch = middlewares.reduceRight((next, middleware) => middleware(store)(next), store.dispatch);
  return store;
}

// A slice: a name, an initial state, and one small reducer per kind of change
function createSlice({ name, initialState, reducers }) {
  const actions = {};
  for (const key of Object.keys(reducers)) {
    actions[key] = payload => ({ type: `${name}/${key}`, payload });
  }
  const reducer = (state = initialState, action) => {
    const [sliceName, key] = action.type.split('/');
    return sliceName === name && reducers[key] ? reducers[key](state, action.payload) : state;
  };
  return { actions, reducer };
}

// Every slice sees every action. A slice that did not change keeps its old reference.
const combineReducers = reducers => (state = {}, action) => {
  let changed = false;
  const next = {};
  for (const [key, reducer] of Object.entries(reducers)) {
    next[key] = reducer(state[key], action);
    if (next[key] !== state[key]) changed = true;
  }
  return changed ? next : state;
};

// Middleware for async work: a function can be dispatched instead of an action
const thunk = store => next => action =>
  typeof action === 'function' ? action(store.dispatch, store.getState) : next(action);

// ---------- Using it ----------
const cart = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added: (state, item) => ({ ...state, items: [...state.items, item] }),
    cleared: () => ({ items: [] }),
  },
});
const user = createSlice({
  name: 'user',
  initialState: { name: 'Anu' },
  reducers: { renamed: (state, name) => ({ ...state, name }) },
});

const store = createStore(combineReducers({ cart: cart.reducer, user: user.reducer }), [thunk]);

let notifications = 0;
store.subscribe(() => notifications++);
const userBefore = store.getState().user;

store.dispatch(cart.actions.added('chip set'));
store.getState().cart.items;                  // ['chip set']
store.getState().user === userBefore;         // true   (an untouched slice keeps its reference)
store.dispatch({ type: 'something/unknown' });
notifications;                                // 1      (an action that changes nothing notifies nobody)

store.dispatch(async dispatch => {            // a thunk: async work, then a normal action
  await null;
  dispatch(cart.actions.added('card deck'));
});
setTimeout(() => console.log(store.getState().cart.items, notifications), 10);
// ['chip set', 'card deck'] 2
```

Connecting it to React:

```tsx
function useSelector<T>(selector: (state: RootState) => T): T {
  // Re-renders this component only when the selected value is a different reference
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

function CartBadge() {
  const count = useSelector(state => state.cart.items.length);   // unaffected by changes to state.user
  return <span>{count}</span>;
}
```

| What Redux Toolkit adds | Why |
|---|---|
| Immer inside `createSlice` | Reducers can be written as `state.items.push(item)`, and an immutable copy is produced |
| `configureStore` | Sensible defaults: DevTools, thunk, and checks for accidental mutation |
| `createAsyncThunk` | Pending, fulfilled and rejected actions for a request |
| RTK Query | Caching, invalidation and loading states for server data |
| Memoised selectors (`createSelector`) | Derived data is recalculated only when its inputs change |
| DevTools | Action log, state diff, time travel |

**Tricky follow-ups**

- **Why must state be immutable?** Change detection is a reference comparison. If a
  reducer mutated the old object, `next !== state` would be false and nothing would
  update.
- **A selector returns a new object every time** (`state => ({ a: state.a })`). The
  reference always differs, so the component re-renders on every action. Select
  primitives, or memoise the selector.
- **Why keep the store outside React?** It can be used by non-React code, tested without
  rendering, and it does not re-render a provider on every change.
- **Why actions at all, instead of calling setters?** An action is a record of what
  happened. That makes logging, undo, replay and debugging possible.
- **How would you add undo?** Keep past, present and future states. Immutability makes it
  cheap, because old states are still intact.
- **Stores without actions.** Zustand and Jotai keep the subscribe-and-select idea and
  drop the action and reducer ceremony. Signals go further and track which values a
  component read.
- **Where does server data go?** Not here. See
  [R10](../02-react-hooks-state-performance.md).

Related: Context vs Redux in [R7](../02-react-hooks-state-performance.md), and state at
scale in [D8](03-architecture-questions.md).

---

### D24. Design a user authentication flow with social login (OAuth, JWT tokens)

**Say this:** "Social login uses OAuth 2.0 with OpenID Connect, and for a web app the
right flow is the authorization code flow with PKCE. My app never sees the user's Google
password. It redirects the browser to the provider. The user logs in there and approves,
and the provider redirects back with a one-time code. That code is exchanged for tokens.
I do the exchange on my own backend, which verifies the ID token, finds or creates the
user, and gives the browser an `httpOnly` session cookie. So the provider's tokens never
reach JavaScript. Two values protect the flow: `state`, a random value I check on return
to stop forged callbacks, and the PKCE verifier, which proves that the app finishing the
flow is the one that started it."

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser (SPA)
  participant S as Our backend
  participant P as Provider (Google)
  U->>B: Clicks "Continue with Google"
  B->>B: Create state and PKCE verifier, and save them
  B->>P: Redirect to /authorize with client_id, redirect_uri, state, code_challenge
  U->>P: Logs in and approves
  P->>B: Redirect to /callback with code and state
  B->>B: Check that state matches the saved value
  B->>S: Send the code and the verifier
  S->>P: Exchange code and verifier for tokens
  P->>S: ID token and access token
  S->>S: Verify the ID token, find or create the user
  S->>B: Set an httpOnly session cookie
  B->>S: API calls carry the cookie
```

Creating the PKCE pair and the authorize URL:

```js
const base64Url = bytes =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function createPkcePair() {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));        // a random secret that stays in the browser
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(hash)) };               // only the hash is sent to the provider
}

createPkcePair().then(({ verifier, challenge }) => {
  const url = new URL('https://accounts.example.com/authorize');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: 'my-web-app',
    redirect_uri: 'https://app.example.com/callback',
    scope: 'openid profile email',
    state: 'a-random-value-saved-in-sessionStorage',
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  console.log(verifier.length, challenge.length, url.searchParams.get('response_type'));
});
// 43 43 code
```

What a JWT is:

```js
// Three base64url parts joined by dots: header.payload.signature
const encode = value => btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = [
  encode({ alg: 'RS256', typ: 'JWT' }),
  encode({ sub: 'user-42', email: 'anu@example.com', exp: 4102444800 }),
  'signature-made-by-the-provider',
].join('.');

function readPayload(jwt) {
  const base64 = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));               // this only decodes. It does not verify anything.
}

readPayload(token).email;                        // 'anu@example.com'
readPayload(token).exp * 1000 > Date.now();      // true   (not expired)
```

| Token | What it is for | Who reads it |
|---|---|---|
| Authorization code | A one-time ticket to exchange for tokens | The backend |
| ID token (a JWT) | Proves who the user is: `sub`, `email`, `name` | Your backend, once, at login |
| Access token | Permission to call the provider's APIs | Only needed if you call them |
| Refresh token | Gets new access tokens | The backend, stored securely |
| Your own session | Keeps the user logged in to your app | An `httpOnly` cookie |

| Decision | Choice | Why |
|---|---|---|
| Flow | Authorization code with PKCE | The implicit flow, which returned tokens in the URL, is no longer recommended |
| Where the code is exchanged | The backend | The client secret and the tokens stay off the browser |
| Session after login | Your own `httpOnly` cookie | JavaScript cannot read it, so XSS cannot steal it |
| Redirect or popup | Redirect | Popups are often blocked and are awkward on mobile |
| Linking accounts | Match on a verified email, with a confirmation step | The same person may sign in with Google today and a password tomorrow |

**Edge cases**

- The user presses Cancel at the provider: the callback has `error=access_denied`. Show
  the login page with a message, not a blank screen.
- `state` does not match: stop and start again. It may be a forged callback.
- The same email already exists with a password: ask the user to log in and link the
  accounts. Do not merge them silently.
- The provider does not return a verified email: do not trust it for linking.
- The user returns to the callback URL from history: the code was already used, so
  redirect to the app.
- Logout: clear your own session. The user is still logged in at the provider, which is
  expected.
- Where to send the user afterwards: store the path they wanted before the redirect, and
  accept only paths inside your own site.

**Tricky follow-ups**

- **Authentication vs authorisation.** OAuth by itself is about authorisation: letting an
  app act for a user. OpenID Connect adds the ID token, which is about who the user is.
- **Why PKCE if the backend has a client secret?** It also protects the code if it is
  intercepted on the way back to the browser, and it is required when there is no backend
  secret, as in a pure single-page or mobile app.
- **Can the frontend trust a JWT it decoded?** For display only. Verification means
  checking the signature against the provider's public key, and the issuer, audience and
  expiry. That is the backend's job.
- **JWT or server session for your own app?** A session id is easy to revoke. A JWT needs
  no lookup but stays valid until it expires, so it is kept short-lived with a refresh
  token.
- **A pure SPA with no backend.** The SPA does the code exchange itself with PKCE, and
  keeps the access token in memory. It is workable, and weaker than the backend approach.

Related: the authentication flow in [A9](../03-react-api-and-auth.md), token refresh in
[C7](../04-coding-questions.md), and security in [D12](03-architecture-questions.md).

---

### D25. Design a real-time leaderboard for a gaming platform with millions of players

The write-up says this tests system design, data structures and real-time systems, and
that you should start with the requirements: update frequency, leaderboard size and query
patterns.

**Say this:** "Nobody looks at a million rows, so I start with what the screen needs:
the top hundred, my own rank, and the players around me. That decides everything. The
server keeps the ranking in a sorted structure, such as a Redis sorted set, which updates
a score and returns a rank in logarithmic time. The client never receives the full list.
It gets a snapshot of the top N, and then small changes over a WebSocket or SSE, each
with a version number so it can detect a missed message. On screen, updates are applied
in batches about once a second, because rows that reshuffle faster than that cannot be
read. Browsing further down is ordinary cursor pagination by rank in a virtualised
list."

#### Requirements

| Question | Why it matters |
|---|---|
| How often do scores change, and how fresh must the board be? | Every change pushed live, or a refresh every few seconds |
| Which views: global top N, my rank, around me, friends, per region? | Each is a different query |
| All-time, or daily and weekly boards? | Several boards, with resets |
| How are ties ordered? | Needs a stable rule, such as who reached the score first |
| Is an exact rank needed for everyone? | Far down the list, "top 12%" may be enough and is much cheaper |

**Assumed here:** global top 100 that updates live, my own rank, the 10 players around
me, and daily plus all-time boards.

#### Architecture

```mermaid
flowchart LR
  Game[Game servers] -->|score events| Rank[Ranking service: sorted set]
  Rank -->|top N changes, a few times a second| Push[Real-time gateway]
  Push -->|WebSocket or SSE| Client[Browser]
  Client -->|snapshot, my rank, pages by rank| API[Leaderboard API]
  API --> Rank
  API --> CDN[CDN: top 100 cached for a second or two]
```

| Query | How it is served |
|---|---|
| Top 100 | A snapshot, cacheable for a second or two at the CDN, then live changes |
| My rank | One lookup. Refreshed when my score changes, and on an interval. |
| Around me | A range query around my rank |
| Browse the list | Cursor pagination by rank, 50 rows a page |
| Friends | The scores of my friends, ranked among themselves |

#### The client: a snapshot, then versioned changes

```js
function createLeaderboardView(topN) {
  const scores = new Map();          // playerId → score. Only the slice the server sent, never every player.
  let version = 0;

  return {
    // The first message: the complete top list
    applySnapshot(snapshot) {
      scores.clear();
      for (const { id, score } of snapshot.entries) scores.set(id, score);
      version = snapshot.version;
    },
    // Later messages: only what changed since the previous version
    applyDelta(delta) {
      if (delta.version !== version + 1) return false;       // a message was missed: ask for a new snapshot
      for (const { id, score } of delta.changes) scores.set(id, score);
      version = delta.version;
      return true;
    },
    top() {
      return [...scores]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))   // highest score first. The id breaks ties.
        .slice(0, topN)
        .map(([id, score], index) => `${index + 1}. ${id} ${score}`);
    },
  };
}

const board = createLeaderboardView(3);
board.applySnapshot({
  version: 1,
  entries: [{ id: 'anu', score: 900 }, { id: 'ravi', score: 850 }, { id: 'meera', score: 800 }],
});
board.top();                                 // ['1. anu 900', '2. ravi 850', '3. meera 800']

board.applyDelta({ version: 2, changes: [{ id: 'meera', score: 950 }, { id: 'asha', score: 870 }] });   // true
board.top();                                 // ['1. meera 950', '2. anu 900', '3. asha 870']

board.applyDelta({ version: 4, changes: [{ id: 'ravi', score: 999 }] });   // false   (version 3 never arrived)
board.top();                                 // ['1. meera 950', '2. anu 900', '3. asha 870']
```

When `applyDelta` returns `false`, the client fetches a fresh snapshot instead of showing
a board that may be wrong.

#### Frontend design

| Concern | Decision |
|---|---|
| State | The top list in an external store. Each row subscribes by player id. |
| Update rate | Buffer changes and apply them about once a second |
| Rank changes | Animate the row moving, using `transform` only. Respect reduced motion. |
| My own row | Pinned at the bottom when I am not in the visible list |
| Browsing | A virtualised list with cursor pagination by rank |
| Stale data | Show the time of the last update, and grey out the board when disconnected |
| Tab in the background | Stop applying changes, and take a new snapshot on return |
| Reconnect | Backoff with jitter, then a new snapshot |
| Many spectators at once | The CDN serves the snapshot. Only the changes go over the socket. |

**Edge cases**

- Ties: the server sorts by score and then by the time the score was reached, so the
  order is the same for everyone.
- A player is banned or a score is corrected: a "removed" change, or a new snapshot.
- My rank is in the millions: show an approximate rank or a percentile.
- The daily board resets at midnight: which timezone? Show a countdown, and switch boards
  cleanly.
- My score changed, but the board has not caught up: show my own new score at once, and
  mark the rank as updating.
- Suspicious scores: validation belongs on the server. The client never submits a score
  the server trusts.

**Tricky follow-ups**

- **Why not send every score change to every client?** Millions of changes a second,
  almost none of them visible to any given user.
- **Why a version number on each change?** Without it, one lost message leaves the board
  wrong for ever, with no way to notice.
- **WebSocket or SSE?** Data flows one way, so SSE is enough and reconnects by itself.
  WebSocket if the client also subscribes to different boards on the same connection.
- **How do you keep the client's map small?** Drop entries that fall well below the
  visible window after each batch.
- **Accessibility.** Do not announce every change. Offer a "pause updates" control, and
  expose the list as a table or ordered list with real rank numbers.
- **How would you test it?** Replay a recorded stream with dropped and reordered
  messages, and assert that the board always matches a fresh snapshot.

Related: the real-time dashboard in [D3](02-design-problems.md).

---

### D26. You need to migrate a legacy frontend codebase to a modern framework. What is your plan?

**Say this:** "I would not do a big-bang rewrite. It stops feature work for months, the
old app keeps changing underneath it, and nothing is delivered until the very end. I
migrate in small steps with the strangler pattern: the old and the new app run side by
side behind the same URLs, and I move one route or one widget at a time until nothing is
left in the old one. The plan has six parts. Agree why we are migrating and how we will
measure success. Audit the old app and put tests and monitoring around its current
behaviour. Build the foundations of the new stack, including how the two apps share the
session, the layout and the API. Migrate one low-risk but real page as a pilot. Then go
route by route, with every new feature built only in the new stack. And delete old code
as each piece moves, so the migration actually finishes."

```mermaid
flowchart LR
  User --> Proxy[Router or reverse proxy]
  Proxy -->|/orders, /reports: not migrated yet| Old[Legacy app]
  Proxy -->|/dashboard, /players: migrated| New[New app]
  Old --> Shared[Shared: session cookie, APIs, design tokens, analytics]
  New --> Shared
```

Each time a route is migrated, one rule in the proxy changes. Rolling back is changing it
back.

| Step | What happens | Output |
|---|---|---|
| 1. Goals | Why migrate: hiring, speed of delivery, performance, an unsupported framework. Pick measures. | A written case with numbers to compare later |
| 2. Audit | List routes, usage, shared pieces, hidden behaviour, third-party scripts | A map, ordered by value and risk |
| 3. Safety net | End-to-end tests of key journeys against the old app. Error and performance monitoring. | A definition of "still works" |
| 4. Foundations | New build, pipeline, design system, API client, authentication shared through the session cookie | An empty app that deploys and logs in |
| 5. Pilot | One real, low-risk page end to end, behind a flag | Proof, and a realistic estimate per page |
| 6. Route by route | Highest value first. New features only in the new stack. Flag and rollback for each. | Steady, visible progress |
| 7. Finish | Remove the old code, its build and its dependencies | One codebase again |

| Strategy | How | When it fits |
|---|---|---|
| Big-bang rewrite | Build everything new, switch on one day | A small app, or a stack that cannot run next to the new one |
| Route by route (strangler) | The proxy or router sends each URL to the old or the new app | Most cases |
| New inside old | Mount new components inside legacy pages, for example as web components | Pages too large to move at once |
| Old inside new | The new shell wraps legacy screens, sometimes in an iframe | The shell and navigation must be modernised first |

| Shared concern | Approach during the migration |
|---|---|
| Login and session | One `httpOnly` session cookie that both apps accept |
| Navigation and layout | The same header and menu in both, built once as a shared piece |
| Look and feel | Shared design tokens, so users do not notice which app they are in |
| State that crosses the boundary | The URL, the session, and server data. Not an in-memory store. |
| URLs and SEO | Keep every URL, or redirect permanently |
| Analytics and monitoring | The same events from both apps, tagged with which app sent them |

**Risks to name**

- It never finishes: the last 20% is the hardest. Track the number of routes left, and
  give the end a date.
- Two frameworks are downloaded during the transition. Split by route so a page loads
  only one.
- Behaviour that nobody remembers, such as a keyboard shortcut or an export. The audit,
  usage data and tests are how you find it.
- The team is learning the new stack while delivering. Pair, set conventions early, and
  start with simple pages.

**Tricky follow-ups**

- **How do you convince the business?** With their numbers, not ours: delivery speed,
  defects, performance, the cost of hiring for the old stack. Incremental delivery means
  value arrives from the first month.
- **What do you migrate first?** Something real but low-risk for the pilot, then the
  pages that change most often, because that is where the new stack pays back.
- **Do you freeze features?** No. That is the point of going step by step. New features
  go into the new stack.
- **How do you prove a migrated page behaves the same?** The same end-to-end tests run
  against the old and the new version, and error rates are compared after release.
- **When is a rewrite the right choice?** A small application, or one whose requirements
  have changed so much that little of the old behaviour should be kept.
- **How do the two apps share components?** Framework-neutral pieces: design tokens,
  web components, or plain functions for the API and formatting.

Related: micro-frontends in [D6](03-architecture-questions.md), and release safety in
[W15](../09-web-apis-and-production.md).

---

### D27. Design an e-commerce frontend supporting 1M+ users. How do you handle scalability, routing, authentication, caching and performance?

**Say this (the short version):** "For a frontend, scaling to a million users mostly
means that most requests never reach my servers, and that each page ships only what it
needs. So I choose the rendering per page. Catalogue pages are the same for everyone, so
they are generated ahead of time and served from a CDN, and refreshed in the background.
What is personal or must be exact, the cart, the stock and the price at checkout, is
fetched by the browser from APIs and never cached publicly. Each route is its own chunk,
and filters live in the URL. Guests can shop with a cart, and login is a session cookie
that merges the guest cart. I plan for sale days: the CDN absorbs the reads, and the
checkout degrades gracefully instead of falling over."

#### Requirements

**In scope:** home, category listing with filters, search, product page, cart, checkout,
account and order history.

| Non-functional requirement | Consequence |
|---|---|
| Found through search engines | Catalogue pages are rendered on the server or ahead of time |
| Mostly mobile, uneven networks | Small bundles, optimised images, fast first content |
| Traffic spikes on sale days | Reads served from a CDN. Checkout protected. |
| Price and stock must be right at purchase | Never trust a cached value at checkout |
| Many teams | Clear boundaries: catalogue, cart and checkout, account |

#### Rendering and caching, page by page

| Page | Rendering | Cached where | Kept fresh by |
|---|---|---|---|
| Home, campaign pages | Static, regenerated on a timer | CDN | Revalidation every few minutes |
| Category listing | Static or server-rendered for the first page of results | CDN, keyed by the URL with its filters | Revalidation. Further pages loaded by the browser. |
| Product page | Static with background regeneration | CDN | Regeneration, plus price and stock fetched by the browser |
| Search results | Server-rendered or client-rendered | Short CDN cache for popular queries | Short lifetime |
| Cart | Client-rendered | Not cached publicly. In the query cache. | Refetch on focus and after every change |
| Checkout | Server-rendered or client-rendered, always fresh | `no-store` | Every step confirmed by the server |
| Account, orders | Client-rendered behind login | `private` | Refetch |

#### Architecture

```mermaid
flowchart LR
  User --> CDN[CDN and edge]
  CDN -->|cached pages and assets| User
  CDN -->|cache miss| Web[Rendering servers]
  Web --> Catalog[Catalogue API]
  User -->|cart, stock, price, checkout| Gateway[API gateway]
  Gateway --> Cart[Cart service]
  Gateway --> Orders[Orders and payments]
  Gateway --> Catalog
  CDN --> Images[Image CDN: resize and convert]
```

#### Routing

- One route per page type, each split into its own chunk, so the product page does not
  download the checkout code.
- Filters, sort and page number live in the URL (`/shoes?color=black&sort=price`), so a
  listing can be shared, cached and restored with Back.
- Prefetch the code and data of a product when its card is hovered or scrolls into view.
- Checkout steps are routes, so Back and refresh work, and each step is guarded.

#### Authentication

| Concern | Decision |
|---|---|
| Guests | A cart without login, identified by an anonymous id in a cookie |
| Login | Session in an `httpOnly` cookie. Social login as an option. |
| Guest cart at login | Merged into the account's cart on the server |
| Protected routes | Account, orders and the payment step. The intended page is remembered. |
| Sensitive data | Card details go straight to the payment provider's fields, never through our JavaScript |

#### State

| State | Where |
|---|---|
| Catalogue data | Server-rendered into the page, then the query cache |
| Cart | Server is the truth. Query cache with optimistic updates. |
| Filters, sort, page | The URL |
| Session, locale, currency | Context, filled by the server |
| Checkout form | Local form state, saved to session storage between steps |
| UI state such as an open menu | Local component state |

#### Performance

| Target | How |
|---|---|
| LCP on the product page | The main image is preloaded with high priority, sized, and served by the image CDN |
| CLS | Dimensions reserved for images, banners and late-loading widgets |
| INP | Little JavaScript on catalogue pages. Heavy widgets load on demand. |
| Long listings | Pagination or "load more", with virtualisation for very long lists |
| Third-party scripts | Analytics, chat and ads load after the page is usable, with a budget |
| Bundle size | Route-level splitting, and a budget checked in the pipeline |

#### Sale day and failure

| Problem | Handling |
|---|---|
| A flood of readers | Served from the CDN. Rendering servers see only cache misses. |
| A cache expires for everyone at once | Serve stale content while regenerating in the background |
| Stock runs out while it is in a cart | The server rejects at checkout. The UI rolls back and offers alternatives. |
| The cart or checkout service is overloaded | A queue or waiting room for checkout, while browsing stays up |
| Recommendations or reviews fail | That section disappears or shows a fallback. The page still sells. |
| Double click on "Pay" | Button disabled, and an idempotency key on the order |

- **SEO:** real URLs, server-rendered content, structured product data, a sitemap.
- **Accessibility:** WCAG AA across the purchase journey: forms, errors, focus, contrast.
- **Internationalisation:** locale, currency and tax decided on the server, and only the
  user's language downloaded.
- **Monitoring:** Web Vitals and errors per page type, and business metrics such as the
  checkout conversion rate with alerts.
- **Security:** the server recalculates every price. Nothing sent by the browser is
  trusted.

#### Trade-offs to say aloud

| Decision | Chosen | Cost |
|---|---|---|
| Static catalogue pages with regeneration | Speed and capacity for free reads | Content can be a few minutes old |
| Price and stock fetched in the browser | Always correct where it matters | An extra request, and a small layout reservation |
| Guest checkout | Fewer abandoned carts | Carts to merge, and less data about the user |
| Optimistic cart updates | The cart feels instant | Rollback handling |
| One app with clear boundaries first | Simple to run | Split into micro-frontends only if teams block each other |

**Tricky follow-ups**

- **The price changed after the page was cached.** The page may show the old price for a
  short time, so the browser fetches the live price, and the cart and checkout always
  use the server's price.
- **How do you personalise a cached page?** Cache the shared shell, and load the personal
  parts, such as recommendations, from the browser or at the edge.
- **Where would you start with micro-frontends?** Checkout, because it has its own team,
  its own release risk and strict requirements.
- **Search with many filter combinations.** Popular combinations are cached. The rest are
  rendered on demand with a short cache.
- **What breaks first at ten times the traffic?** Anything not behind the CDN: search,
  cart and checkout APIs. That is where rate limits, queues and fallbacks go.

Related: the cart with many users in
[R42](../11-react-effects-forms-and-scenarios.md), architecture at scale in
[D5](03-architecture-questions.md), caching in [D10](03-architecture-questions.md), and
rendering modes in [R16](../02-react-hooks-state-performance.md).

---

Back to the [system design index](README.md).
