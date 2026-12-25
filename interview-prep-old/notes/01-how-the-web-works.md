# 01 — How the web works (network side)

Before the browser can render anything, it has to **find** a server, **connect** to it,
**ask** for a resource and **receive** bytes. This page covers that half.

## 1. The big picture

- **Client**: the browser (or any HTTP client) that asks for resources.
- **Server**: a machine that answers requests with HTML, JSON, images, etc.
- **URL**: the address of a resource.
- **HTTP**: the request/response protocol (stateless — each request stands alone).
- **DNS**: the phone book that maps names (`shop.example.com`) to IP addresses.

## 2. What happens when you type a URL and press Enter

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser
  participant D as DNS resolver
  participant S as Server / CDN
  U->>B: types shop.example.com
  B->>B: URL or search? HSTS? cache / service worker hit?
  B->>D: where is shop.example.com?
  D-->>B: 203.0.113.10 (cached for TTL)
  B->>S: TCP handshake (SYN, SYN-ACK, ACK)
  B->>S: TLS handshake (certificate, keys)
  B->>S: GET / (Host, Cookie, Accept...)
  S-->>B: 200 OK + headers + HTML
  B->>B: parse HTML, discover CSS/JS/images
  B->>S: more requests (often reusing the connection)
  B->>U: pixels on screen (see page 02)
```

Step by step:

1. **Input handling** — is it a URL or a search term? If the domain is on the HSTS
   list, the browser upgrades to `https` without trying `http`.
2. **Caches first** — a registered **service worker** may answer; otherwise the
   **HTTP cache** (memory/disk) may have a fresh copy.
3. **DNS lookup** — browser cache → OS cache (and `hosts` file) → recursive resolver
   (ISP, 1.1.1.1, 8.8.8.8) → root server → TLD server (`.com`) → authoritative server.
   The answer is cached for its TTL.
4. **Connection** — TCP three-way handshake, then TLS 1.3 (one round trip). With
   **HTTP/3**, QUIC combines transport and TLS over UDP, saving round trips.
5. **Request** — method, path, headers (`Host`, `Cookie`, `Accept`, `User-Agent`).
6. **Server side** — CDN edge → load balancer → reverse proxy (Nginx) → app server →
   database/cache → response. A CDN may answer from the edge without touching origin.
7. **Response** — status line, headers (`Content-Type`, `Cache-Control`, `Set-Cookie`),
   body. Usually compressed (gzip/brotli/zstd).
8. **Rendering** — the browser parses HTML and requests sub-resources ([page 02](02-browser-internals-and-rendering.md)).

> Interview tip: walk through these layers in order and say where latency comes from
> (DNS, handshakes, server time, download size, render-blocking resources).

## 3. URL anatomy, origin and site

```
https://shop.example.com:443/products/42?sort=price&page=2#reviews
└─┬─┘   └──────┬───────┘ └┬┘└────┬─────┘└───────┬────────┘└──┬───┘
scheme       host       port   path          query        fragment
```

- The **fragment** (`#reviews`) is never sent to the server; it is client-only
  (hash routing relies on this).
- **Origin** = scheme + host + port. `https://a.example.com` and
  `https://b.example.com` are **different origins**.
- **Site** = scheme + registrable domain (`example.com`). Those two are the **same site**.
  Cookies' `SameSite` uses "site"; the same-origin policy uses "origin".

```js
const url = new URL('https://shop.example.com/products/42?sort=price#reviews');
url.origin;                    // "https://shop.example.com"
url.searchParams.get('sort');  // "price"
url.searchParams.set('page', '2');
url.toString();                // ...?sort=price&page=2#reviews
```

## 4. HTTP essentials

### Methods

| Method | Purpose | Safe | Idempotent | Body |
|---|---|---|---|---|
| GET | Read | Yes | Yes | No |
| HEAD | Headers only | Yes | Yes | No |
| POST | Create / action | No | No | Yes |
| PUT | Replace whole resource | No | Yes | Yes |
| PATCH | Partial update | No | Not guaranteed | Yes |
| DELETE | Remove | No | Yes | Optional |
| OPTIONS | Capabilities / CORS preflight | Yes | Yes | No |

- **Safe** = does not change server state. **Idempotent** = repeating it gives the
  same final state (important for retries).

### Status codes worth knowing

| Range | Common codes |
|---|---|
| 2xx success | 200 OK, 201 Created, 204 No Content |
| 3xx redirect | 301 Moved Permanently, 302 Found, 304 Not Modified, 307/308 (keep method) |
| 4xx client | 400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404, 409 Conflict, 422 Unprocessable, 429 Too Many Requests |
| 5xx server | 500, 502 Bad Gateway, 503 Unavailable, 504 Gateway Timeout |

401 means "who are you?" (not logged in). 403 means "I know who you are; you can't do this."

### Important headers

| Header | Direction | Purpose |
|---|---|---|
| `Content-Type` | both | Body format (`application/json`, `text/html`) |
| `Accept` | request | Formats the client accepts |
| `Authorization` | request | Credentials, e.g. `Bearer <token>` |
| `Cookie` / `Set-Cookie` | req / res | Session state |
| `Cache-Control`, `ETag` | response | Caching rules and validators |
| `Content-Encoding` | response | `br`, `gzip`, `zstd` compression |
| `Location` | response | Redirect target |
| `Origin` | request | Who is asking (CORS) |

## 5. HTTP versions

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Transport | TCP | TCP | QUIC over UDP |
| Requests per connection | One at a time (browsers open ~6 per host) | Many multiplexed streams | Many independent streams |
| Head-of-line blocking | At HTTP level | At TCP level (one lost packet stalls all streams) | Removed at transport level |
| Header compression | None | HPACK | QPACK |

Consequence: domain sharding and aggressive sprite/concatenation were HTTP/1.1 hacks.
With HTTP/2+, splitting code into multiple chunks is cheap; bundling still helps
compression and avoids long dependency waterfalls.

## 6. HTTP caching

```mermaid
flowchart TD
  R[Request] --> C{In cache?}
  C -- no --> N[Go to network]
  C -- yes --> F{Fresh? max-age not expired}
  F -- yes --> U[Use cached copy, no request]
  F -- no --> V[Revalidate: If-None-Match ETag]
  V --> S{Server}
  S -- 304 Not Modified --> U2[Use cached copy, refresh freshness]
  S -- 200 + new body --> N2[Replace cache]
```

| Directive | Meaning |
|---|---|
| `max-age=N` | Fresh for N seconds |
| `no-cache` | May store, but **revalidate every time** before use |
| `no-store` | Never store (sensitive data) |
| `private` / `public` | Only browser may cache / shared caches (CDN) may too |
| `s-maxage=N` | Freshness for shared caches (CDN) |
| `immutable` | Never changes while fresh — skip revalidation |
| `stale-while-revalidate=N` | Serve stale while fetching a fresh copy in the background |

**Standard SPA strategy:**

```
index.html                 Cache-Control: no-cache
/assets/app.3f9a1c.js      Cache-Control: public, max-age=31536000, immutable
```

Hashed filenames change when content changes, so they can be cached "forever";
`index.html` is always revalidated so users pick up new hashes after a deploy.

## 7. Cookies and state

HTTP is stateless; cookies add state.

```
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600
```

| Attribute | Effect |
|---|---|
| `HttpOnly` | JavaScript cannot read it (`document.cookie`) — limits token theft via XSS |
| `Secure` | Sent only over HTTPS |
| `SameSite=Strict` | Never sent on cross-site requests |
| `SameSite=Lax` | Sent on top-level navigations (GET), not cross-site subrequests; Chromium's default when absent |
| `SameSite=None` | Sent cross-site; requires `Secure` |
| `Domain`, `Path` | Scope |
| `Max-Age` / `Expires` | Persistence; without them it's a session cookie |

Third-party cookies are blocked or restricted in Safari and Firefox and can be
restricted by users in Chrome — don't design new features that depend on them.

## 8. Same-origin policy and CORS

- **Same-origin policy (SOP)**: a page can *send* requests to other origins, but its
  scripts can't *read* the response unless the other server allows it.
- **CORS** is how a server opts in:

```
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Credentials: true
Access-Control-Allow-Methods: GET, POST, PUT
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Max-Age: 600
```

A **preflight** (`OPTIONS`) is sent before the real request when the request is not
"simple": a method other than GET/HEAD/POST, a non-safelisted header such as
`Authorization`, or a `Content-Type` other than `text/plain`,
`multipart/form-data` or `application/x-www-form-urlencoded` (so JSON bodies preflight).

Traps:

- `Access-Control-Allow-Origin: *` cannot be combined with credentials.
- CORS is enforced **by browsers**. It doesn't protect your server from `curl`;
  authorization still belongs on the server.
- A CORS error in the console is a server configuration issue, not something the
  frontend "fixes" with `mode: 'no-cors'` (that gives an unreadable opaque response).

## 9. Infrastructure vocabulary

| Term | One-line meaning |
|---|---|
| CDN | Geographically distributed caches serving static assets near users |
| Edge | Running code/caching at CDN locations (edge functions, middleware) |
| Load balancer | Spreads traffic across server instances |
| Reverse proxy | Front server (Nginx) that terminates TLS, compresses, routes, caches |
| Origin | Your actual server behind the CDN |
| TTL | How long a cached entry (DNS, CDN) is valid |

## 10. Interview checks

1. Walk through "type URL, press Enter" in 60 seconds. Where can it be slow?
2. Difference between origin and site? Which one do cookies' `SameSite` use?
3. `no-cache` vs `no-store`?
4. Why can hashed JS files be cached for a year but `index.html` can't?
5. When does a request trigger a CORS preflight?
6. Why is HTTP/2 better than HTTP/1.1, and what problem does HTTP/3 still solve?
7. Which cookie attributes would you use for a session cookie, and why?
8. 401 vs 403?
9. What is idempotency and why does it matter for retries?

Next: [02 — Inside the browser](02-browser-internals-and-rendering.md)
