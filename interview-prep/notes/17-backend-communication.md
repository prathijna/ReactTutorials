# 17 — Talking to the backend: fetch, REST, GraphQL, WebSocket, SSE

## 1. The options at a glance

| Technique | Direction | Connection | Format | Typical use |
|---|---|---|---|---|
| `fetch` + REST | Client → server, request/response | Short-lived HTTP | JSON | CRUD, most app data |
| GraphQL | Request/response (+ subscriptions) | HTTP (subscriptions over WebSocket/SSE) | JSON | Many clients needing different data shapes |
| Short polling | Client asks repeatedly | Repeated HTTP | JSON | Simple "check every 30 s" |
| Long polling | Server holds request until data/timeout | Repeated long HTTP | JSON | Legacy realtime fallback |
| **SSE** (Server-Sent Events) | **Server → client** only | One long HTTP response | Text events | Notifications, live feeds, progress, token streaming |
| **WebSocket** | **Both ways**, full duplex | One persistent TCP connection after HTTP upgrade | Text or binary frames | Chat, collaboration, multiplayer, trading |
| WebRTC | Peer to peer | UDP-based | Media + data channels | Video calls, P2P file transfer |

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  Note over C,S: Short polling
  C->>S: anything new?
  S-->>C: no
  C->>S: anything new?
  S-->>C: yes, data
  Note over C,S: SSE
  C->>S: GET /events (Accept: text/event-stream)
  S-->>C: event 1
  S-->>C: event 2 (same response keeps streaming)
  Note over C,S: WebSocket
  C->>S: HTTP Upgrade: websocket
  S-->>C: 101 Switching Protocols
  C->>S: message
  S-->>C: message
  S-->>C: message
```

## 2. `fetch` fundamentals

```js
const res = await fetch('/api/products?category=phones', {
  headers: { Accept: 'application/json' },
});
if (!res.ok) throw new Error(`HTTP ${res.status}`);   // fetch does NOT reject on 404/500
const products = await res.json();

await fetch('/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ productId: 'p1', qty: 2 }),
  credentials: 'include',               // send cookies cross-origin (default: same-origin)
  signal: AbortSignal.timeout(8000),    // timeout
});

// Uploading a file: let the browser set the multipart boundary (don't set Content-Type)
const form = new FormData();
form.append('avatar', fileInput.files[0]);
await fetch('/api/avatar', { method: 'POST', body: form });
```

| Gotcha | Detail |
|---|---|
| HTTP errors resolve | Only **network failures**/CORS/abort reject. Check `res.ok`. |
| Body is a stream | Read it once (`json()`, `text()`, `blob()`); `res.clone()` to read twice |
| Cookies | `credentials: 'same-origin'` by default; `'include'` for cross-origin (needs CORS `Allow-Credentials`) |
| No timeout by default | Use `AbortSignal.timeout(ms)` |
| No upload progress | `XMLHttpRequest` still provides upload progress events |

| | `fetch` | axios |
|---|---|---|
| Built in | Yes | Library |
| Rejects on 4xx/5xx | No | Yes |
| JSON | Manual `res.json()` / `JSON.stringify` | Automatic |
| Interceptors | Write a wrapper | Built in |
| Upload progress | No | Yes (uses XHR in browsers) |
| Cancellation | `AbortController` | `AbortController` (`signal`) |

## 3. Design an API client (one place for cross-cutting concerns)

Components should call `api.get('/orders')`, never build headers or handle token
refresh themselves.

```js
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message ?? `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

let refreshing = null;
function refreshSession() {
  // Many requests failing with 401 at once → exactly ONE refresh call (single flight)
  refreshing ??= fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
    .then(res => { if (!res.ok) throw new ApiError(res.status); })
    .finally(() => { refreshing = null; });
  return refreshing;
}

async function request(path, { method = 'GET', body, signal, retryOn401 = true } = {}) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    method,
    signal,
    credentials: 'include',                         // HttpOnly session/refresh cookies
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 401 && retryOn401) {
    await refreshSession();                         // if refresh fails, this throws → logout flow
    return request(path, { method, body, signal, retryOn401: false });
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data); // normalized error shape for the UI
  return data;
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
```

Add as needed: retries with backoff for idempotent requests ([page 09](09-async-javascript.md)),
request IDs for tracing, and mapping DTOs to UI models (adapter pattern).

## 4. REST essentials

| Concern | Convention |
|---|---|
| Resources | Nouns: `/orders`, `/orders/42`, `/orders/42/items` |
| Actions | HTTP methods: `GET` read, `POST` create, `PUT`/`PATCH` update, `DELETE` remove |
| Filtering/sorting | Query params: `/orders?status=paid&sort=-createdAt` |
| Pagination | **Offset** (`?page=3&limit=20`) — simple, unstable when data changes; **cursor** (`?after=abc&limit=20`) — stable for feeds/infinite scroll |
| Status codes | `201` + `Location` on create, `204` on delete, `409` conflicts, `422` validation |
| Idempotency | `Idempotency-Key` header on POST payments so retries don't double-charge |
| Concurrency | `ETag` + `If-Match` → `412` if someone else changed it |
| Versioning | `/v1/` path or header |

## 5. GraphQL

One endpoint, a **typed schema**, and the client asks for **exactly the fields it needs**.

```graphql
type Product { id: ID!, name: String!, price: Int!, reviews(first: Int): [Review!]! }
type Query { product(id: ID!): Product }
type Mutation { addToCart(productId: ID!, qty: Int!): Cart! }
type Subscription { priceChanged(productId: ID!): Product! }
```

```js
// No library needed to call it
const res = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query Product($id: ID!) {
      product(id: $id) { id name price reviews(first: 3) { rating text } }
    }`,
    variables: { id: 'p1' },
  }),
});
const { data, errors } = await res.json();   // errors can arrive with HTTP 200 — check them
```

| Pros | Cons |
|---|---|
| No over-fetching/under-fetching; one round trip for nested data | HTTP caching harder (POST to one URL) → clients use a **normalized cache** (`__typename` + `id`) |
| Strong types → codegen for TypeScript | Server must guard against expensive queries (depth/complexity limits) |
| Evolve without versions (deprecate fields) | N+1 queries on the server → solved with DataLoader batching |
| Great for many clients (web, mobile) with different needs | More tooling; errors are not HTTP status codes |

Clients: Apollo Client, urql, Relay (heavy on fragments/colocation), or TanStack Query
with plain fetch. **Persisted queries** send a hash instead of the query text (smaller,
allow-listing for security).

## 6. Polling

```js
// Short polling with backoff when the tab is hidden; TanStack Query's
// refetchInterval / refetchOnWindowFocus usually covers this for you.
function poll(fn, ms) {
  let timer;
  let stopped = false;
  const tick = async () => {
    try { await fn(); } catch { /* log, keep polling */ }
    if (!stopped) timer = setTimeout(tick, document.hidden ? ms * 4 : ms);
  };
  tick();
  return () => { stopped = true; clearTimeout(timer); };
}
```

Long polling: the client sends a request; the server responds only when data exists
(or after ~30 s); the client immediately sends the next request. Works everywhere, but
SSE/WebSocket are simpler and cheaper today.

## 7. Server-Sent Events (SSE)

A normal HTTP response that **never ends**, with `Content-Type: text/event-stream`.

```
id: 42
event: order-updated
data: {"orderId":"o1","status":"shipped"}

```

(Each event ends with a blank line.)

```js
// Server (Node/Express)
app.get('/api/orders/stream', (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  const unsubscribe = orderEvents.subscribe(order => {
    res.write(`id: ${order.version}\nevent: order-updated\ndata: ${JSON.stringify(order)}\n\n`);
  });
  const keepAlive = setInterval(() => res.write(': ping\n\n'), 15_000); // comment line keeps proxies happy
  req.on('close', () => { unsubscribe(); clearInterval(keepAlive); });
});
```

```js
// Client
const source = new EventSource('/api/orders/stream', { withCredentials: true });
source.addEventListener('order-updated', e => updateOrder(JSON.parse(e.data)));
source.onerror = () => {
  // The browser reconnects automatically and sends Last-Event-ID so the server can resume.
  if (source.readyState === EventSource.CLOSED) showOfflineBanner();
};
// later: source.close();
```

Strengths: simple, plain HTTP (proxies, HTTP/2 multiplexing, auth cookies), **automatic
reconnection with resume**. Limits: server → client only; `EventSource` can only do
**GET** with **no custom headers** (use cookies); text only; on HTTP/1.1 each stream
uses one of ~6 connections per domain shared by all tabs.

**AI chat/token streaming** usually needs POST with a body, so apps use `fetch` and read
`response.body` as a stream (often in SSE format) — see [page 10](10-iterators-and-generators.md).

## 8. WebSocket

1. Client sends an HTTP request with `Upgrade: websocket`.
2. Server replies `101 Switching Protocols`.
3. The same TCP connection now carries **frames in both directions** until closed.

Things the browser API does **not** do for you: reconnect, heartbeats, message
acknowledgement, resubscription, request/response correlation. And it can't set custom
headers — authenticate with a cookie, a short-lived ticket in the URL, or a first
"auth" message.

```js
class RealtimeClient {
  #url;
  #ws = null;
  #retries = 0;
  #queue = [];
  #listeners = new Map();
  #closedByUser = false;
  #heartbeat = null;

  constructor(url) {
    this.#url = url;
  }

  connect() {
    this.#closedByUser = false;
    const ws = new WebSocket(this.#url);
    this.#ws = ws;

    ws.addEventListener('open', () => {
      this.#retries = 0;
      this.#queue.splice(0).forEach(data => ws.send(data));     // flush messages sent while offline
      this.#heartbeat = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send('{"type":"ping"}');
      }, 25_000);                                               // keeps idle proxies from closing it
      this.#emit('connected');                                  // callers re-subscribe to channels here
    });

    ws.addEventListener('message', event => {
      const { type, payload } = JSON.parse(event.data);
      this.#emit(type, payload);
    });

    ws.addEventListener('close', () => {
      clearInterval(this.#heartbeat);
      if (this.#closedByUser) return;
      const delay = Math.min(30_000, 500 * 2 ** this.#retries++) * (0.5 + Math.random()); // backoff + jitter
      setTimeout(() => this.connect(), delay);
    });
  }

  send(type, payload) {
    const data = JSON.stringify({ type, payload });
    if (this.#ws?.readyState === WebSocket.OPEN) this.#ws.send(data);
    else this.#queue.push(data);
  }

  on(type, listener) {
    if (!this.#listeners.has(type)) this.#listeners.set(type, new Set());
    this.#listeners.get(type).add(listener);
    return () => this.#listeners.get(type)?.delete(listener);
  }

  close() {
    this.#closedByUser = true;
    this.#ws?.close(1000, 'client closed');
  }

  #emit(type, payload) {
    this.#listeners.get(type)?.forEach(listener => listener(payload));
  }
}

export const realtime = new RealtimeClient('wss://api.example.com/ws'); // one shared connection
realtime.connect();
```

```jsx
// React: subscribe in an effect, unsubscribe in cleanup
function OrderStatus({ orderId }) {
  const [status, setStatus] = useState('unknown');
  useEffect(() => {
    const offConnected = realtime.on('connected', () => realtime.send('subscribe', { orderId }));
    const offStatus = realtime.on('order-status', msg => {
      if (msg.orderId === orderId) setStatus(msg.status);
    });
    realtime.send('subscribe', { orderId });    // server treats repeated subscribes as no-ops
    return () => {
      realtime.send('unsubscribe', { orderId });
      offConnected();
      offStatus();
    };
  }, [orderId]);
  return <p>Status: {status}</p>;
}
```

**Scaling WebSockets** (system design follow-up): connections are stateful and
long-lived, so you need sticky sessions or a **pub/sub backplane** (Redis, Kafka, NATS)
so any server instance can deliver a message to any user; plan connection limits per
node, graceful draining on deploy, and reconnect storms (jitter!). Managed options:
Socket.IO adapter, Ably, Pusher, AWS API Gateway WebSockets.

## 9. Choosing the transport

| Scenario | Choice | Why |
|---|---|---|
| Normal CRUD screens | REST (or GraphQL) + query cache | Simple, cacheable |
| Mobile + web needing different shapes of the same data | GraphQL | Client-specified fields |
| Notification bell, live scores, deploy logs, order tracking | **SSE** | One-way, auto-reconnect, plain HTTP |
| LLM token streaming | `fetch` streaming (SSE format) | Needs POST body |
| Chat, collaborative editing, multiplayer, live trading orders | **WebSocket** | Low-latency two-way |
| Data changes every few minutes | Polling (`refetchInterval`) | Simplest |
| Video/voice calls | WebRTC | Media, P2P |

## 10. Auth and security when calling APIs

| | `HttpOnly` cookie session | Bearer token in JS memory |
|---|---|---|
| XSS can steal it? | No (JS can't read it) | Yes, if attacker runs JS in your page |
| CSRF risk? | Yes → `SameSite=Lax/Strict` + CSRF token for unsafe methods | No (not sent automatically) |
| Cross-domain APIs | Needs CORS with credentials, same-site setup | Easy |
| Survives refresh | Yes | No → silent refresh using an `HttpOnly` refresh cookie |

**BFF (Backend for Frontend)**: a thin server owned by the frontend team that holds
tokens server-side, sets `HttpOnly` cookies, aggregates microservice calls into
screen-shaped responses, and hides internal APIs. Also the pattern behind SSR
frameworks' server routes/actions.

```mermaid
flowchart LR
  B[Browser SPA] -- cookie session --> BFF[BFF / Next.js server]
  BFF -- service tokens --> U[User service]
  BFF --> O[Order service]
  BFF --> P[Product service]
```

Rules: never ship secrets/API keys that grant privileged access in frontend code;
validate on the server; treat all client input as untrusted.

## 11. Data patterns on top of the transport

### Optimistic update with rollback

```js
async function toggleLike(postId) {
  const previous = postsStore.get(postId);
  postsStore.set(postId, {                       // update UI immediately
    ...previous,
    liked: !previous.liked,
    likes: previous.likes + (previous.liked ? -1 : 1),
  });
  try {
    await api.put(`/posts/${postId}/like`, { liked: !previous.liked });
  } catch {
    postsStore.set(postId, previous);            // roll back on failure
    toast('Could not update like. Please retry.');
  }
}
```

Other patterns: stale-while-revalidate caching, request deduplication, cursor-based
infinite queries, offline mutation queue (IndexedDB + replay on `online`), prefetching
on hover.

## 12. How this differs between MPA, SPA and SSR apps

| App type | How the UI gets data |
|---|---|
| MPA | Server queries DB and renders HTML; forms POST and the server redirects (Post/Redirect/Get) |
| SPA | Browser calls JSON APIs with `fetch`; caches in memory (TanStack Query) |
| SSR / RSC framework | Server components or loaders fetch on the server; client components fetch for interactions; server actions handle mutations |

## 13. Interview checks

1. Why doesn't `fetch` reject on a 500? How do you handle it?
2. How do you add a timeout and cancellation to `fetch`?
3. Design an API client: auth, refresh-on-401 (single flight), errors, retries.
4. Offset vs cursor pagination?
5. REST vs GraphQL — trade-offs; how is GraphQL cached on the client?
6. Polling vs long polling vs SSE vs WebSocket — pick for chat, notifications, LLM streaming.
7. What does `EventSource` give you for free? What are its limits?
8. Walk through the WebSocket handshake. What must you build yourself (reconnect, heartbeat…)?
9. How do you authenticate a WebSocket from the browser?
10. How do you scale WebSocket servers?
11. Cookie session vs bearer token — XSS and CSRF implications?
12. What is a BFF and why use one?
13. Implement an optimistic update with rollback.

Previous: [16 — SPA, MPA, routing and rendering](16-spa-mpa-routing-and-rendering.md) · Next: [18 — Monolith and micro-frontends](18-monolith-and-micro-frontends.md)
