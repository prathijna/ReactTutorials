# Web APIs, backend concepts and production: questions from real interview experiences

Back to the [index](README.md).

Frontend interviews at the experienced level go beyond React: how the browser talks to
the server, what can go wrong in production, and how you would notice.

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- `js` blocks run as they are with `node` (version 18 or newer) or in the browser console.
- `javascript` blocks are fragments that need a browser or a server around them, so they
  do not run alone.

| # | Question | Repeats |
|---|---|---|
| W1 | What is CORS, and why is it needed? | +1 |
| W2 | How do you handle security in APIs? XSS, CSRF and token storage | +4 |
| W3 | How do you handle errors in REST APIs? | |
| W4 | What is API versioning, and why is it important? | |
| W5 | How do you monitor and debug API latency? | |
| W6 | An API returns 1 lakh records and the app becomes slow | +1 |
| W7 | How do you know production is down or throwing errors? | +2 |
| W8 | Push notifications and live notifications | |
| W9 | What is a service worker, and what can it intercept? | |
| W10 | `Cache-Control`: `max-age` vs `s-maxage` vs `no-store`, and caching strategies | +2 |
| W11 | A user clicks Submit twice. Where does the guarantee live? | +1 |
| W12 | A socket drops, every client reconnects and refetches at the same second | |
| W13 | Why are there two `await`s when using `fetch`? | |
| W14 | Can an API return data in chunks? How do you know the response is complete? | |
| W15 | How do you reduce deployment pipeline issues? | +1 |
| W16 | What is a SIT environment, and why is it important? | +1 |
| W17 | Agile: sprint, stand-up, review, retrospective, story points, Definition of Done | |
| W18 | Improving page load time for a global audience | |
| W19 | A component breaks after a library upgrade: managing dependencies | |
| W20 | A critical UI feature is failing during peak traffic: how to mitigate | |
| W21 | A/B testing without affecting current users | |

---

### [+1] W1. What is CORS, and why is it needed?

**Say this:** "Browsers follow the same-origin policy: JavaScript on one origin cannot
read responses from another origin. An origin is the scheme, host and port together. CORS,
Cross-Origin Resource Sharing, is the way a server says which other origins may read its
responses, using response headers such as `Access-Control-Allow-Origin`. In one sentence:
CORS protects the user, not the server. It stops a malicious page from using the user's
browser, with the user's cookies, to read data from another site. It is enforced by the
browser, so the fix for a CORS error is always on the server, never in frontend code."

| Compared with `https://app.example.com` | Same origin? | Why |
|---|---|---|
| `https://app.example.com/players` | Yes | Only the path differs |
| `http://app.example.com` | No | Different scheme |
| `https://api.example.com` | No | Different host |
| `https://app.example.com:8443` | No | Different port |

A request that is not "simple" (for example it sends JSON, an `Authorization` header, or
uses PUT or DELETE) is first checked with a preflight request:

```http
OPTIONS /players HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: PUT
Access-Control-Request-Headers: content-type, authorization

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, PUT, DELETE
Access-Control-Allow-Headers: content-type, authorization
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 600
```

Only if this answer allows it does the browser send the real PUT.

**Tricky follow-ups**

- **Does CORS stop the request reaching the server?** For simple requests, no. The server
  receives and processes it. The browser only refuses to let the page read the response.
  That is why CORS is not a defence against CSRF.
- **Why does the same request work in Postman or curl?** They are not browsers, so nothing
  enforces the same-origin policy.
- **Cookies with CORS.** The client sends `credentials: 'include'`, and the server must
  reply with `Access-Control-Allow-Credentials: true` and a specific origin. The wildcard
  `*` is not allowed together with credentials.
- **How do you fix a CORS error?** Configure the server to allow your origin. During
  development, use the dev server's proxy so the browser sees one origin.
- **`mode: 'no-cors'`** does not fix it. The request is sent, but the response is opaque
  and cannot be read.
- **Reducing preflights.** `Access-Control-Max-Age` lets the browser cache the answer.
  Serving the API from the same origin through a reverse proxy removes them completely.
- **What is not covered by CORS?** `<img>`, `<script>` and form submissions to another
  origin have always been allowed. CORS covers reading responses from scripts.

---

### [+4] W2. How do you handle security in APIs? XSS, CSRF and where tokens live

Asked as: "How would you handle security in APIs?", "What strategies do you use to
improve frontend security (XSS, CSRF, etc.)?", "How would you secure sensitive data in a
frontend-heavy application (tokens, storage, API calls)?"

**Say this:** "The rule is that the server never trusts the client. Every request is
authenticated, authorised and validated on the server, because anything in the browser
can be changed by the user. On top of that: HTTPS everywhere, short-lived access tokens,
rate limiting, strict CORS, and no secrets in frontend code. On the frontend side I
defend against two main attacks. XSS, where an attacker gets their script to run in my
page: I rely on React's escaping, never inject raw HTML without sanitising it, and add a
Content Security Policy. CSRF, where another site makes the user's browser send a request
with their cookies: `SameSite` cookies and a CSRF token. And I keep tokens out of
`localStorage`."

| Layer | Measure |
|---|---|
| Transport | HTTPS only, HSTS |
| Authentication | Short-lived access token, refresh token in an `httpOnly` cookie |
| Authorisation | Checked on the server for every request and every object, not only hidden in the UI |
| Input | Validate and sanitise on the server. Parameterised queries. |
| Output | Return only the fields the client needs. No stack traces in errors. |
| Abuse | Rate limiting, request size limits, CAPTCHA on sensitive forms |
| Browser | Strict CORS allow-list, CSP, `SameSite` cookies, CSRF token |
| Secrets | Never in frontend code or `.env` files that are bundled. Keep them on a backend. |

| Attack | What happens | Defence |
|---|---|---|
| XSS (cross-site scripting) | Attacker's script runs inside your page and can read data or act as the user | Escape output (React does by default), sanitise any HTML, CSP, `httpOnly` cookies |
| CSRF (cross-site request forgery) | Another site triggers a request that carries the user's cookies | `SameSite` cookies, CSRF token, check the `Origin` header |
| Token theft | A script or extension reads the token | Keep it in memory or an `httpOnly` cookie, and keep it short-lived |
| Clickjacking | Your page is shown inside an invisible frame | `frame-ancestors` in CSP, or `X-Frame-Options` |
| Vulnerable dependency | A package you install contains malicious code | Lock file, audit tools, update regularly |

```tsx
// Safe: React escapes text, so a comment containing <script> is shown as text
const safe = <p>{comment.text}</p>;

// Dangerous: raw HTML runs whatever is inside it
const dangerous = <div dangerouslySetInnerHTML={{ __html: comment.html }} />;

// If rich text is a requirement, sanitise it first with a maintained library
const cleaned = <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(comment.html) }} />;

// A link built from user input can run script: allow only safe schemes
const isSafeUrl = (url: string) => /^(https?:|mailto:)/i.test(url);
const link = isSafeUrl(profile.website) ? <a href={profile.website} rel="noopener noreferrer">Website</a> : null;
```

```http
Set-Cookie: refresh_token=abc123; HttpOnly; Secure; SameSite=Lax; Path=/api/auth
Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'
```

**Tricky follow-ups**

- **Why not `localStorage` for tokens?** Any script on the page can read it, so one XSS
  bug or one compromised package leaks the token. JavaScript cannot read an `httpOnly`
  cookie.
- **Does an `httpOnly` cookie make XSS harmless?** No. The attacker's script can still
  send requests as the user while the page is open. It only stops the token being copied
  away.
- **Is hiding the admin button security?** No. The API must check the role itself. See
  [A12](03-react-api-and-auth.md).
- **Can an API key be kept secret in a React app?** No. Everything in the bundle is
  public. Call your own backend, which holds the key.
- **What does CSP do?** It tells the browser which sources of script, style and frames
  are allowed, so an injected inline script does not run.
- **XSS vs CSRF in one line.** XSS abuses the trust the user has in your site. CSRF
  abuses the trust your site has in the user's browser.
- **IDOR.** Changing `/orders/41` to `/orders/42` must not show another user's order. The
  server has to check ownership of every object.

The architecture view of the same topic is in
[system design D12](system-design/03-architecture-questions.md).

---

### W3. How do you handle errors in REST APIs?

**Say this:** "On the API side, errors use the correct HTTP status code and one
consistent body: a machine-readable code, a message, and field-level details for
validation errors, with no internal details such as stack traces. On the client I handle
them in one place. The API layer turns every failed response into one error type, and
the UI decides by status: 401 refreshes the session or goes to login, 403 shows 'no
access', 404 shows 'not found', 422 puts messages next to the form fields, and 5xx or a
network failure shows a retry. Only safe requests are retried automatically, with a
growing delay, and unexpected errors are reported to monitoring."

| Status | Meaning | What the UI does |
|---|---|---|
| 400 | The request was malformed | Fix the client code. Show a generic message. |
| 401 | Not authenticated | Refresh the token, or go to login |
| 403 | Authenticated but not allowed | "You do not have access". Do not retry. |
| 404 | Not found | "Not found" with a way back |
| 409 | Conflict with the current state | Reload the latest version and ask the user |
| 422 | Validation failed | Show the messages next to the fields |
| 429 | Too many requests | Wait for `Retry-After`, then retry |
| 500, 502, 503, 504 | Server or gateway failure | Retry safe requests with backoff. Offer Retry. |
| No response | Offline, timeout, CORS | "Check your connection". Retry when back online. |

```js
// Turn any failed response into one error shape the whole app can rely on
async function toApiError(response) {
  let body = null;
  try {
    body = await response.json();
  } catch {
    // the error body was not JSON, for example an HTML page from a gateway
  }
  const error = new Error(body?.message ?? `Request failed with status ${response.status}`);
  error.status = response.status;
  error.code = body?.code ?? 'UNKNOWN';
  error.fieldErrors = body?.errors ?? {};
  error.retryable = response.status >= 500 || response.status === 429;
  return error;
}

const validation = new Response(
  JSON.stringify({ code: 'VALIDATION_FAILED', message: 'Check the form', errors: { email: 'Already registered' } }),
  { status: 422 },
);
const gatewayCrash = new Response('<html>Bad Gateway</html>', { status: 502 });

toApiError(validation).then(e => console.log(e.status, e.code, e.fieldErrors.email, e.retryable));
// 422 VALIDATION_FAILED Already registered false
toApiError(gatewayCrash).then(e => console.log(e.status, e.code, e.message, e.retryable));
// 502 UNKNOWN Request failed with status 502 true
```

**Tricky follow-ups**

- **An API that returns 200 with `{ error: ... }` in the body.** It breaks monitoring,
  caching and every generic client. If you must consume one, convert it to a thrown error
  in the API layer.
- **Which requests are safe to retry?** GET, and PUT or DELETE when they are idempotent.
  A POST is retried only with an idempotency key (see W11).
- **How do you connect a user's error to a server log?** The server returns a request or
  trace id in a header. The client shows or reports it with the error.
- **What should the user see?** A message they can act on, in plain words. Never a raw
  status code or a stack trace.
- **Partial failure.** One of several calls failing should fail only its own section. See
  [R37](08-react-more.md).
- **A standard format.** RFC 9457 "problem details" (`application/problem+json`) defines
  fields such as `type`, `title`, `status` and `detail`.

---

### W4. What is API versioning, and why is it important?

**Say this:** "Versioning lets an API change without breaking the clients that already
use it. It matters because the server cannot update every client at once: mobile apps
stay installed for months, a single-page app can stay open in a tab for days, and other
teams integrate on their own schedule. A new version is needed only for a breaking
change, such as removing or renaming a field or changing its type. Adding an optional
field is not breaking. Old versions are kept for a while, marked deprecated, and then
removed."

| Approach | Example | Pros | Cons |
|---|---|---|---|
| URL path | `/api/v1/players` | Obvious, easy to route, cache and test | The URL changes for every client |
| Header | `Accept: application/vnd.club.v2+json` | Clean URLs | Hidden, harder to try in a browser |
| Query parameter | `/api/players?version=2` | Simple | Easy to forget, muddles caching |
| No versions, only additive changes | New optional fields, never remove | Nothing to migrate | Old fields accumulate |

**Tricky follow-ups**

- **What counts as breaking?** Removing or renaming a field, changing a type, making an
  optional input required, changing what a status code means, or changing a default.
- **How does the frontend stay safe?** Be tolerant: ignore unknown fields, do not depend
  on field order, and handle a missing optional field. Generate types from the API
  contract so a breaking change fails the build.
- **Deprecation.** Announce it, return a `Deprecation` or `Sunset` header, measure who
  still calls the old version, and remove it only when usage is gone.
- **A deployed SPA still running the old JavaScript.** It keeps calling the old contract,
  so the backend must stay compatible during the rollout, or the app must detect a new
  version and ask the user to reload.
- **GraphQL** usually avoids versions: fields are added, and old ones are marked
  `@deprecated`.

---

### W5. How would you monitor and debug API latency?

**Say this:** "First I find where the time goes. In the browser's Network tab, the timing
breakdown shows DNS, connection, TLS, waiting for the first byte and download. A long
wait for the first byte means the server or the network path. A long download means a
large payload. For real users I collect request durations per endpoint and look at the
95th and 99th percentiles, not the average. To follow one slow request through the
backend I use a trace id that is passed across services, and the `Server-Timing` header
shows the backend's own breakdown in DevTools. Then I fix the largest part."

| Where the time goes | How it shows up | Typical fix |
|---|---|---|
| Too many requests in a row | A staircase in the Network tab | Run them in parallel, or combine them into one endpoint |
| Server processing | Long "waiting for server response" | Database indexes, caching, fixing N+1 queries |
| Large payload | Long "content download" | Pagination, fewer fields, compression |
| Connection setup | DNS, TCP and TLS on every call | Keep-alive, HTTP/2, `preconnect` |
| Distance | Slow for far-away users only | CDN or regional servers |
| Client side | The response is fast but the screen is not | Profile the rendering, not the API |

```javascript
// Browser only: how long each API call took, split into phases
for (const entry of performance.getEntriesByType('resource')) {
  if (!entry.name.includes('/api/')) continue;
  console.log(entry.name, {
    total: Math.round(entry.duration),
    waitingForServer: Math.round(entry.responseStart - entry.requestStart),   // time to first byte
    download: Math.round(entry.responseEnd - entry.responseStart),
  });
}
```

```http
HTTP/1.1 200 OK
Server-Timing: db;dur=182, cache;desc="miss", render;dur=24
X-Request-Id: 7f3a9c12
```

**Tricky follow-ups**

- **Why percentiles?** An average of 200ms can hide one user in twenty waiting three
  seconds. p95 and p99 show the slow experiences.
- **It is slow for users but fast for you.** Compare by region, network type and device.
  Throttle the network in DevTools, and look at real-user data instead of your laptop.
- **How do you get alerted?** An alert on p95 latency or error rate per endpoint, and a
  synthetic check that calls key endpoints every minute.
- **What can the frontend do when the API stays slow?** Cache responses, show stale data
  while refetching, prefetch on hover, load below-the-fold data later, and show
  skeletons.
- **Timing fields are zero for another origin.** Cross-origin timing is hidden unless
  that server sends `Timing-Allow-Origin`.

---

### [+1] W6. An API returns 1 lakh records and the app becomes slow. How do you optimise it?

**Say this:** "The first question is why the browser receives 100,000 records at all. No
one reads that many rows, so the real fix is on the API: pagination or cursor-based
loading, with filtering, sorting and searching done on the server, and only the fields
the screen needs. If the client truly must hold them all, for example for offline use or
an export, I attack each cost separately. Network: compression and streaming. Rendering:
virtualise, so only visible rows are in the DOM. Processing: do filtering and sorting in
a Web Worker or in chunks, and index by id with a `Map`. Memory: do not copy the array
into several stores."

| Cost | Symptom | Fix |
|---|---|---|
| Download | Long wait, large transfer size | Pagination, fewer fields, gzip or Brotli |
| JSON parsing | The page freezes when the response arrives | Smaller pages, streaming, parse in a worker |
| Rendering | Scrolling and typing lag | Virtualisation, pagination in the UI |
| Filtering and sorting | Each keystroke is slow | Do it on the server. Otherwise debounce, memoise, or use a worker. |
| Lookups | `find` inside a loop | Build a `Map` index once |
| Memory | The tab grows and slows down | Keep one copy, drop pages that are far away |

```js
// Process a large array in slices, so the browser can paint and handle input in between
async function processInChunks(items, handleItem, chunkSize = 5000) {
  for (let start = 0; start < items.length; start += chunkSize) {
    items.slice(start, start + chunkSize).forEach(handleItem);
    await new Promise(resolve => setTimeout(resolve, 0));      // give the event loop a turn
  }
}

const records = Array.from({ length: 100_000 }, (_, id) => ({ id, amount: id % 100 }));

let total = 0;
let otherWork = 0;
const timer = setInterval(() => otherWork++, 0);              // stands in for the UI staying responsive
processInChunks(records, record => {
  total += record.amount;
}).then(() => {
  clearInterval(timer);
  console.log(total, otherWork > 0 ? 'other work ran in between' : 'the thread was blocked');
});
// 4950000 other work ran in between

const byId = new Map(records.map(record => [record.id, record]));   // build once
byId.get(99_999).amount;                                            // 99   (no scan of 100,000 items)
```

**Tricky follow-ups**

- **Offset or cursor pagination?** Offset (`?page=500`) gets slower on deep pages and
  shifts when rows are inserted. A cursor (`?after=lastId`) is stable and fast.
- **The user wants to search across everything.** Search on the server and return the
  first page of matches. Client-side search needs all the data, which is the original
  problem.
- **The user wants to export everything.** Generate the file on the server and give a
  download link. Do not build it from rows held in the browser.
- **When is a Web Worker worth it?** When a calculation takes long enough to delay
  input, roughly more than 50ms. Sending the data to the worker has a cost too.
- **What do you measure?** Transfer size and time in the Network tab, long tasks in the
  Performance panel, and INP for typing and scrolling.

A virtualised list is in [R11](02-react-hooks-state-performance.md), and an accessible one
in [R36](08-react-more.md).

---

### [+2] W7. As a developer, how do you know if your production application is down or throwing errors?

**Say this:** "I should know before a user tells me, so I rely on monitoring and alerts,
not on reports. Four things. Error tracking: uncaught errors, unhandled promise
rejections and error-boundary errors are sent to a tool such as Sentry, with source maps
and the release version, and I get an alert for a new error or a spike. Uptime checks: a
synthetic monitor loads the site and calls a health endpoint every minute from outside.
Real-user monitoring: error rate, failed API calls and Core Web Vitals from actual
sessions. And release health: after each deploy I compare the error rate of the new
version with the previous one, and roll back if it is worse."

| Signal | Tells you | Typical tool |
|---|---|---|
| Uptime or synthetic check | The site or API does not respond at all | Pingdom, Datadog Synthetics, a scheduled Playwright script |
| Frontend error tracking | JavaScript errors, with stack trace, browser and release | Sentry, Datadog RUM |
| API failure rate | A rise in 5xx or timeouts per endpoint | APM, gateway metrics, RUM |
| Real-user performance | The app works but has become slow | `web-vitals` sent to analytics |
| Logs and traces | What happened on the server for one request | ELK, Splunk, OpenTelemetry |
| Business metric | Orders or logins dropped although nothing reports an error | Product analytics with an alert |

**Tricky follow-ups**

- **The site is up, but users see a blank page.** A JavaScript error during the first
  render. Uptime checks pass because the server answers 200. Only frontend error tracking
  or a synthetic test that waits for real content catches it.
- **Why tag errors with the release version?** To see at once which deploy introduced an
  error, and to stop old noise hiding new problems.
- **Alert fatigue.** Alert on rates and on new issues, not on every single error. Filter
  known noise, such as errors caused by browser extensions.
- **What do you do first when the alert fires?** Check the scope and the last deploy.
  Roll back or switch off the feature flag if users are affected. Investigate after.
- **Errors that never reach the console.** See
  [P2](05-project-typescript-accessibility.md) for the global handlers and the error
  boundary.

The design of a full monitoring setup is in
[system design D11](system-design/03-architecture-questions.md).

---

### W8. How would you implement push notifications and live notifications in a web application?

**Say this:** "They are two different problems. Live notifications reach a user who has
the app open: the server sends events over a persistent connection, and the page shows a
toast and updates the unread badge. I use Server-Sent Events when data only flows from
server to client, WebSocket when the client also sends, and polling as the simple
fallback. Push notifications reach a user whose tab is closed. That needs a service
worker, the Push API and the Notification API: the user grants permission, the browser
gives me a subscription, my server stores it and sends messages through the browser
vendor's push service, and the service worker wakes up and shows the notification."

| Technique | Direction | Works when the tab is closed | Use for |
|---|---|---|---|
| Polling | Client asks every N seconds | No | Simple needs, low frequency |
| Long polling | Client asks, server answers when there is news | No | A fallback where sockets are blocked |
| Server-Sent Events | Server to client, over HTTP | No | Notifications, feeds, progress. Reconnects by itself. |
| WebSocket | Both directions | No | Chat, collaboration, trading screens |
| Web Push | Server to browser, through a push service | Yes | Re-engaging a user who is not on the site |

```javascript
// Live, while the tab is open: Server-Sent Events
const events = new EventSource('/api/notifications/stream', { withCredentials: true });
events.addEventListener('notification', event => {
  const notification = JSON.parse(event.data);
  showToast(notification.title);
  incrementUnreadBadge();
});

// Push, while the site is closed. Step 1, in the page: ask permission and subscribe.
async function enablePush() {
  if ((await Notification.requestPermission()) !== 'granted') return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: VAPID_PUBLIC_KEY,
  });
  await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(subscription),                 // the server stores this and uses it to send pushes
  });
}

// Step 2, in the service worker: the browser wakes it when a push arrives
self.addEventListener('push', event => {
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, data: { url: data.url } }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data.url));
});
```

**Tricky follow-ups**

- **When do you ask for permission?** After the user does something that shows interest,
  with an explanation. Asking on page load gets blocked, and a blocked permission is hard
  to undo.
- **The connection drops.** Reconnect with backoff and jitter, and fetch what was missed
  using the last event id (see W12).
- **Several tabs open.** Each would open its own connection and show the same toast.
  Share one connection with a `SharedWorker` or coordinate with `BroadcastChannel`.
- **The same notification arrives by socket and by push.** Give every notification an id
  and ignore duplicates.
- **Authentication for a WebSocket.** Browsers cannot set headers on it. Use the session
  cookie, or a short-lived token sent in the first message.
- **Web Push on iPhone** works only for sites added to the home screen, on recent iOS
  versions. Plan a fallback such as email.
- **The source of truth.** Notifications are stored on the server. The live channel is
  only a hint to fetch or display them, so nothing is lost while offline.

The system design version is in
[system design: real-time dashboard](system-design/02-design-problems.md).

---

### W9. What is a service worker, and what can it intercept?

**Say this:** "A service worker is a script the browser runs in the background, separate
from the page. It sits between my pages and the network like a programmable proxy. It can
intercept every network request made by the pages in its scope, including page
navigations, scripts, styles, images and API calls, and answer from the cache, from the
network, or with a response it builds itself. It also receives push messages and
background sync events while the site is closed. It has no access to the DOM, it works
only over HTTPS, and it does not control a page on the very first visit, because it is
installed during that visit."

```javascript
// sw.js
const CACHE = 'static-v3';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(['/', '/offline.html', '/app.css'])));
});

self.addEventListener('activate', event => {
  // delete caches left behind by older versions
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))),
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;                  // writes go straight to the network

  if (request.mode === 'navigate') {
    // pages: try the network, fall back to an offline page
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
    return;
  }
  // static files: cache first, then the network
  event.respondWith(caches.match(request).then(cached => cached ?? fetch(request)));
});

// In the page
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
```

| It can | It cannot |
|---|---|
| Intercept requests from pages in its scope, to any origin | Touch the DOM or `window` |
| Serve cached responses when offline | Use `localStorage` (it uses the Cache API and IndexedDB) |
| Receive push messages and show notifications | Run on plain HTTP (except `localhost`) |
| Retry failed requests later with background sync | Control a page before it has been installed |
| Talk to pages with `postMessage` | Keep running forever. The browser stops it when idle. |

**Tricky follow-ups**

- **Lifecycle.** Install, then waiting, then activate. A new version waits until every
  tab using the old one is closed, unless it calls `skipWaiting()`.
- **Users are stuck on an old version.** A cache-first strategy for HTML keeps serving the
  old page. Use network-first for HTML, and show a "new version available" prompt.
- **Scope.** A worker at `/app/sw.js` controls only pages under `/app/`. Put it at the
  root to control the whole site.
- **Service worker vs Web Worker.** A Web Worker runs heavy calculations for one page and
  dies with it. A service worker is a network proxy shared by all pages of the origin and
  outlives them.
- **How is it different from the HTTP cache?** The HTTP cache follows the server's
  headers. A service worker follows your code, so it can decide per request.
- **Caching strategies.** Cache first for hashed static files, network first for HTML and
  fresh data, stale-while-revalidate for data that may be slightly old.

---

### [+2] W10. `Cache-Control`: `max-age` vs `s-maxage` vs `no-store`, and caching strategies

Asked as: "Cache-Control headers, max-age vs s-maxage vs no-store", "advanced caching
strategies on the frontend (HTTP caching, service workers, stale-while-revalidate)".

**Say this:** "`Cache-Control` tells browsers and CDNs whether and for how long they may
reuse a response. `max-age` is how many seconds any cache may use it without asking the
server. `s-maxage` is the same, but only for shared caches such as a CDN, and it
overrides `max-age` there. `no-store` means do not keep it anywhere, which is for
sensitive data. The standard recipe is: static files with a hash in the name are cached
for a year and marked `immutable`, the HTML is `no-cache` so it is always revalidated,
and personal API responses are `private` or `no-store`."

| Directive | Meaning |
|---|---|
| `max-age=600` | Any cache may reuse the response for 600 seconds |
| `s-maxage=3600` | Shared caches (CDN, proxy) may reuse it for an hour. Overrides `max-age` for them. |
| `no-store` | Do not store it anywhere |
| `no-cache` | Store it, but check with the server before every use |
| `private` | Only the user's browser may store it, never a CDN |
| `public` | Any cache may store it |
| `immutable` | It will never change, so do not even revalidate |
| `stale-while-revalidate=60` | Serve the old copy at once and refresh it in the background |
| `must-revalidate` | Once stale, never use it without checking |

```http
# JavaScript, CSS and images with a hash in the file name: cache for a year
Cache-Control: public, max-age=31536000, immutable

# index.html: always check, so a new deploy is picked up
Cache-Control: no-cache

# A public page: browsers keep it 1 minute, the CDN 10 minutes
Cache-Control: public, max-age=60, s-maxage=600, stale-while-revalidate=30

# Personal or sensitive API data
Cache-Control: private, no-store
```

Revalidation: the browser sends `If-None-Match` with the `ETag` it has. If nothing
changed, the server answers `304 Not Modified` with no body.

The layers of caching, from closest to the user outwards:

| Layer | Controlled by | Good for |
|---|---|---|
| In-memory data cache (TanStack Query, SWR) | Your code: `staleTime`, invalidation | API data while the app is open |
| Service worker cache | Your code | Offline use, custom rules per request |
| Browser HTTP cache | Response headers | Static files, repeat visits |
| CDN | `s-maxage`, purge API | Serving many users close to them |
| Server cache | Backend | Expensive queries |

**Tricky follow-ups**

- **`no-cache` vs `no-store`.** `no-cache` still stores the response but revalidates each
  time, which is cheap when the answer is 304. `no-store` keeps nothing.
- **Why are hashed file names safe to cache for a year?** A change in content changes the
  name, so the old URL is never requested again. The HTML that points to the names must
  stay fresh.
- **After a deploy, users still see the old app.** The HTML was cached. Send it with
  `no-cache`, and purge the CDN.
- **What is stale-while-revalidate?** Show the cached copy immediately and fetch a fresh
  one in the background. It exists as an HTTP directive and as the default behaviour of
  libraries such as SWR and TanStack Query.
- **A logged-in user's data cached by a CDN** is a data leak. Mark it `private`.
- **Cache invalidation on the client.** After a mutation, invalidate or update the
  queries that depend on it.

---

### [+1] W11. A user clicks Submit twice. Where does the guarantee live, frontend or backend?

Asked as: "A user clicks Submit twice. Where does the guarantee live, frontend or
backend?", "A user clicks the Save button multiple times, causing multiple API calls".

**Say this:** "Both do something, but the guarantee lives in the backend. The frontend
prevents accidents: it disables the button while the request is pending. That is for
user experience. It cannot be the guarantee, because a request can also be repeated by a
retry after a timeout, by a second tab, by a page refresh, or by a client I do not
control. So the backend must make the operation idempotent: the client sends a unique
idempotency key with the request, and the server stores it with the result. If the same
key arrives again, the server returns the stored result and does not perform the action a
second time. A unique constraint in the database is the last line of defence."

```js
// A fake server that remembers idempotency keys
const results = new Map();      // key → result. On a real server: a table with a unique key column.
let ordersCreated = 0;

function createOrder({ idempotencyKey, amount }) {
  if (results.has(idempotencyKey)) return results.get(idempotencyKey);   // seen before: same answer, no new order

  const result = (async () => {
    await new Promise(resolve => setTimeout(resolve, 20));               // stands in for the database write
    ordersCreated++;
    return { orderId: ordersCreated, amount };
  })();
  results.set(idempotencyKey, result);    // stored before the write finishes, so a request arriving meanwhile waits for it
  return result;
}

// The client creates one key per user action and reuses it for every retry of that action.
// In a browser: crypto.randomUUID(), created when the form is opened.
const key = 'a3f1c9';

Promise.all([
  createOrder({ idempotencyKey: key, amount: 500 }),     // first click
  createOrder({ idempotencyKey: key, amount: 500 }),     // second click, or an automatic retry
]).then(([first, second]) => console.log(first.orderId, second.orderId, 'orders created:', ordersCreated));
// 1 1 orders created: 1
```

| Layer | What it does | Is it a guarantee? |
|---|---|---|
| Disable the button while pending | Stops accidental double clicks | No. It can be bypassed in several ways. |
| Debounce or ignore repeat clicks | Stops rapid clicks | No |
| Idempotency key checked by the server | The same action is performed once however often it is sent | Yes |
| Unique constraint in the database | Two identical records cannot exist | Yes, as a last defence |
| Idempotent HTTP methods (PUT, DELETE) | Repeating gives the same end state | Yes, by design |

**Tricky follow-ups**

- **When is the key created?** Once per user intention, for example when the form is
  opened. If a new key were created for each click, two clicks would be two orders.
- **Which methods are idempotent?** GET, PUT and DELETE. POST is not, which is why it
  needs the key.
- **The first request timed out. Did it succeed?** The client cannot know. It retries
  with the same key, and the server answers with the result of the first attempt.
- **Why is disabling the button still worth doing?** It saves requests and tells the user
  that something is happening.
- **How long does the server keep keys?** Long enough to cover retries, commonly a day.

The React implementation of "only the last Save counts" is
[C14](10-coding-more.md).

---

### W12. A socket drops, every client reconnects, and they all refetch at the same second. What does the client do differently?

**Say this:** "That is a thundering herd: thousands of clients doing the same thing at
the same instant, which can take the server down again just as it recovers. The client
changes three things. One: reconnect with exponential backoff and random jitter, so each
client waits a different, growing time. Two: after reconnecting, do not refetch
everything. Send the id of the last event received and ask only for what was missed. If a
full refetch is unavoidable, delay it by a random amount and fetch only what is on
screen. Three: respect the server's signals, such as `Retry-After`, and stop retrying
while the tab is hidden or the device is offline."

```js
// Exponential backoff with full jitter: a random wait between 0 and a limit that doubles each attempt
function reconnectDelay(attempt, { base = 1000, max = 30_000 } = {}) {
  const limit = Math.min(max, base * 2 ** attempt);
  return Math.random() * limit;
}

[0, 1, 2, 3, 10].map(attempt => Math.min(30_000, 1000 * 2 ** attempt));   // [1000, 2000, 4000, 8000, 30000]   (the limits)

// 1,000 clients lose the connection at the same moment. How many arrive in the busiest 100ms?
function busiest100ms(delays) {
  const buckets = new Map();
  for (const delay of delays) {
    const bucket = Math.floor(delay / 100);
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
  }
  return Math.max(...buckets.values());
}

const fixedDelay = Array.from({ length: 1000 }, () => 1000);              // everyone waits exactly one second
const withJitter = Array.from({ length: 1000 }, () => reconnectDelay(2)); // spread across 0 to 4 seconds

busiest100ms(fixedDelay);            // 1000   (the server is hit by everyone together)
busiest100ms(withJitter) < 100;      // true   (about 25 per 100ms on average)
```

```javascript
// The reconnect loop
let attempt = 0;
let lastEventId = null;

function connect() {
  const socket = new WebSocket(`${SOCKET_URL}?after=${lastEventId ?? ''}`);   // resume from where we stopped
  socket.onopen = () => {
    attempt = 0;                                           // a healthy connection resets the backoff
  };
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    lastEventId = message.id;
    applyUpdate(message);
  };
  socket.onclose = () => {
    if (document.hidden || !navigator.onLine) return;      // wait for visibilitychange or the online event instead
    setTimeout(connect, reconnectDelay(attempt++));
  };
}
```

**Tricky follow-ups**

- **Why does jitter matter more than backoff?** Backoff alone keeps the clients in step:
  they all retry after 1 second, then all after 2. Jitter spreads them out.
- **What should the server do?** Rate-limit, shed load with 503 and `Retry-After`, and
  support resuming from an event id so that reconnecting is cheap.
- **Refetching after a reconnect.** Invalidate only the queries on screen, and add a
  small random delay. Data for screens that are not open can wait until they are.
- **Server-Sent Events** do part of this for you: the browser reconnects automatically
  and sends `Last-Event-ID`.
- **When do you give up?** Never completely, but cap the delay, show "Reconnecting…" so
  the user knows the data may be old, and offer a manual retry.
- **The same problem elsewhere.** Many tabs polling on the same schedule, a cache that
  expires for everyone at once, and retries after an outage. The answer is the same:
  add randomness.

---

### W13. Why do we use two `await` statements with the Fetch API?

**Say this:** "Because a response arrives in two stages. The promise returned by `fetch`
resolves as soon as the status line and headers arrive, before the body has been
downloaded. That is the first `await`, and it gives me a `Response` so I can check the
status early. The body is a stream that is still coming in. Methods such as
`response.json()` read the whole stream and parse it, which takes time, so they return a
promise too. That is the second `await`."

```js
(async () => {
  // Stands in for: const response = await fetch('/api/players/7')
  const response = await Promise.resolve(new Response(JSON.stringify({ id: 7, name: 'Anu' }), { status: 200 }));

  // After the first await: status and headers are known. The body has not been read.
  console.log(response.status, response.ok, response.bodyUsed);      // 200 true false

  const reading = response.json();                 // starts reading the body
  console.log(typeof reading.then);                // function   (it is a promise, because reading takes time)

  const data = await reading;                      // second await: the body is fully read and parsed
  console.log(data.name, response.bodyUsed);       // Anu true

  try {
    await response.json();                         // a body can be read only once
  } catch (error) {
    console.log(error.name);                       // TypeError
  }
})();
```

**Tricky follow-ups**

- **Why is this design useful?** You can look at the status and headers and decide not to
  download a large body at all, or read it as a stream piece by piece.
- **Forgetting the second `await`.** `const data = response.json()` gives a promise, so
  `data.name` is `undefined`.
- **Other ways to read the body.** `text()`, `blob()`, `arrayBuffer()`, `formData()`, or
  `response.body.getReader()` for streaming.
- **Reading the body twice.** Use `response.clone()` before the first read.
- **Why does Axios need only one `await`?** It waits for the whole body and parses it
  before resolving, so the result is already in `response.data`.
- **Where does a 404 show up?** After the first `await`, in `response.ok`. See
  [A2](03-react-api-and-auth.md).

---

### W14. Can an API return data in chunks? How do you know when the complete response has been received?

**Say this:** "Yes. With HTTP streaming the server sends the body in pieces as it
produces them, instead of building everything first. In the browser, `response.body` is a
`ReadableStream`. I get a reader and call `read()` in a loop. Each call gives me the next
chunk, and when the server closes the stream, `read()` returns `done: true`. That is how I
know the response is complete. Network chunks do not line up with my messages, so I keep
a buffer and split on a delimiter, usually a newline. Many streaming APIs also send an
explicit final message, so the end of the data is clear even if the connection is cut."

```js
// A fake server response that arrives in four pieces
const encoder = new TextEncoder();
const body = new ReadableStream({
  start(controller) {
    for (const piece of ['{"id":1}\n{"id"', ':2}\n', '{"id":3', '}\n']) controller.enqueue(encoder.encode(piece));
    controller.close();                                   // the server has finished
  },
});
const response = new Response(body);                      // stands in for: await fetch('/api/players/stream')

(async () => {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const players = [];
  let buffer = '';
  let chunks = 0;

  while (true) {
    const { done, value } = await reader.read();          // waits for the next chunk
    if (done) break;                                      // done: true means the response is complete
    chunks++;
    buffer += decoder.decode(value, { stream: true });    // a chunk can end in the middle of a line
    const lines = buffer.split('\n');
    buffer = lines.pop();                                 // keep the unfinished last line for the next chunk
    for (const line of lines) {
      if (line) players.push(JSON.parse(line));           // one complete JSON object per line
    }
  }
  console.log(chunks, 'chunks,', players.length, 'players:', players.map(player => player.id));
})();
// 4 chunks, 3 players: [1, 2, 3]
```

| Way to deliver data in parts | How the client knows it is complete |
|---|---|
| Pagination (`?page=2` or a cursor) | The response says there is no next page: `nextCursor: null` |
| HTTP streaming, read with `getReader()` | `read()` returns `done: true` |
| Server-Sent Events | The connection stays open. The server sends its own "finished" event. |
| WebSocket messages | An application-level "complete" message |
| A normal response with `Content-Length` | The browser has received that many bytes. `fetch` resolves the body for you. |

**Tricky follow-ups**

- **Why can I not parse each chunk as JSON?** A chunk is an arbitrary slice of bytes. One
  object can be split across two chunks, and one chunk can hold several objects.
- **What is `{ stream: true }` for?** A multi-byte character can also be split between
  chunks. The decoder keeps the partial bytes until the rest arrives.
- **The connection drops halfway.** `read()` rejects. Keep what you have, show that the
  result is incomplete, and resume from the last item if the API supports it.
- **Showing download progress.** Add up `value.length` and compare with the
  `Content-Length` header, when the server sends one.
- **Stopping early.** `reader.cancel()`, or abort the request with an `AbortController`.
- **Where is this used?** AI chat answers, large exports, logs, and progress updates.

Rendering a stream without stuttering is [R35](08-react-more.md).

---

### [+1] W15. How can you reduce deployment pipeline issues?

**Say this:** "Most pipeline problems come from differences between environments and
from finding errors late. So I make the pipeline catch problems early and make each
deploy small and reversible. Every pull request runs lint, type checking, unit tests and
a production build, with dependencies installed from the lock file so the build is
repeatable. The same build artifact moves through the environments, with configuration
supplied from outside, so what was tested is what goes live. After each deploy an
automated smoke test checks the main flows, and rollback is one step. Risky changes go
behind feature flags, so deploying and releasing are separate."

| Problem | Prevention |
|---|---|
| "Works on my machine" | Pinned Node version, lock file, `npm ci`, the same commands locally and in CI |
| Errors found only at deploy time | Lint, type check, tests and a build on every pull request |
| Missing or wrong environment variable | Validate the configuration when the app starts and in CI. Keep a `.env.example`. |
| Tested one build, deployed another | Build once, and promote the same artifact through SIT, UAT and production |
| Flaky tests blocking the pipeline | Fix or quarantine them. Do not get used to re-running. |
| Slow pipeline | Cache dependencies, run jobs in parallel, test only what changed |
| A bad release reaches every user | Canary or staged rollout, feature flags, automatic rollback on an error spike |
| Users load old files after a deploy | Hashed file names, HTML not cached, keep the previous assets for a while |
| Large, risky releases | Small pull requests, merged and deployed often |

**Tricky follow-ups**

- **Deploy vs release.** Deploying puts the code in production. Releasing switches the
  feature on for users. Feature flags separate the two.
- **What is a smoke test?** A short automated check after deployment that the app loads
  and the most important flows work.
- **The frontend and backend are deployed separately.** Keep API changes backward
  compatible, and deploy the backend first when the frontend needs a new field.
- **A secret appeared in the pipeline logs.** Use the CI tool's secret storage with
  masking, and rotate the secret.
- **What happened the last time your pipeline failed?** Have a real example ready, with
  the cause and what you changed.

The design of a full pipeline is in
[system design D14](system-design/03-architecture-questions.md).

---

### [+1] W16. What is a SIT environment, and why is it important?

**Say this:** "SIT stands for System Integration Testing. It is the environment where
separately built parts are deployed together for the first time: the frontend, the real
backend services, the database and third-party systems, and tested as one system. Before
that, each part was tested alone, often against mocks. SIT is where differences between
the mock and the real thing show up, such as a changed API contract, authentication,
configuration and data problems. Finding them there is far cheaper than in user
acceptance testing or production."

| Environment | Purpose | Who uses it |
|---|---|---|
| Local | Build and unit test a feature | The developer |
| Dev | The team's latest merged code, running together | Developers |
| SIT | All systems integrated, tested end to end | QA and developers |
| UAT | Business users confirm it meets the requirement | Business users, product owner |
| Pre-production or staging | A copy of production for final checks and performance tests | QA, operations |
| Production | Real users | Everyone |

The names and the number of environments vary between companies. Describe the ones your
project used.

**What a frontend developer finds in SIT**

- An API returns a field with a different name, type or nullability than the mock did.
- CORS, cookies or single sign-on behave differently with real domains.
- An environment variable or feature flag is missing or points to the wrong service.
- Real data has cases the mock never had: empty lists, long text, missing values.
- Timing problems with real latency: races, timeouts, loading states that were never
  seen locally.

**Tricky follow-ups**

- **SIT vs UAT.** SIT asks "do the systems work together?" and is done by the technical
  team. UAT asks "is this what the business wanted?" and is done by users.
- **SIT vs integration tests.** Integration tests are automated tests in the codebase.
  SIT is an environment and a testing phase, where both manual and automated end-to-end
  tests run.
- **A defect is found in SIT.** Reproduce it, find out whether the frontend, the backend
  or the contract is wrong, fix it on a branch, and redeploy to SIT for a retest.
- **How do you reduce SIT surprises?** Agree the API contract early (OpenAPI), generate
  types and mocks from it, and use contract tests.

---

### W17. Agile: sprint, planning, stand-up, review, retrospective, story points, Definition of Done

**Say this:** "We work in sprints, fixed periods of usually two weeks, each ending with
working software. In sprint planning the team picks items from the top of the backlog and
commits to what fits its capacity. In the daily stand-up, about fifteen minutes, each
person says what they finished, what they will do next and what is blocking them. At the
end, the sprint review demonstrates the work to stakeholders for feedback, and the
retrospective is the team's own discussion of what went well and what to change in how
we work."

| Term | What it is |
|---|---|
| Sprint | A fixed period, commonly two weeks, with a goal and a set of stories |
| Product backlog | The ordered list of everything that could be built, owned by the product owner |
| Backlog refinement | Clarifying, splitting and estimating upcoming stories before planning |
| Sprint planning | The team chooses the stories for the sprint and how to deliver them |
| Daily stand-up | A short daily sync on progress, plan and blockers. It is not a status report to a manager. |
| Sprint review | A demo of the finished work to stakeholders, to get feedback |
| Retrospective | The team reviews its own process and picks improvements |
| Story points | A relative estimate of effort, complexity and uncertainty. Not hours. |
| Velocity | Points completed per sprint, used to plan the next one |
| Definition of Done | The shared checklist a story must meet to count as finished |
| Definition of Ready | What a story needs before the team can start it |
| Acceptance criteria | The conditions that one specific story must satisfy |

A typical Definition of Done for a frontend story: the code is reviewed and merged, unit
tests are written and passing, it works in the supported browsers and screen sizes,
accessibility has been checked, it is deployed to the test environment, QA has passed it,
and the acceptance criteria are met.

**Tricky follow-ups**

- **Why story points and not hours?** People estimate relative size more reliably than
  time, and points include uncertainty. A 5 is roughly twice a 2 or 3, whoever does it.
- **A story is not finished at the end of the sprint.** It goes back to the backlog and
  is re-planned. It earns no partial points. The retrospective looks at why.
- **Review vs retrospective.** The review is about the product and includes stakeholders.
  The retrospective is about the team's way of working and is for the team only.
- **Definition of Done vs acceptance criteria.** The Definition of Done applies to every
  story. Acceptance criteria belong to one story.
- **Scrum vs Kanban.** Scrum works in fixed sprints with ceremonies. Kanban is a
  continuous flow with limits on work in progress.
- **Answer from your experience.** Say how long your sprints were, which tool you used
  (Jira, for example), and one thing a retrospective changed.

More behavioural questions: [behavioural question bank](../question-bank/08-behavioral.md).

---

### W18. What strategies would you use to improve page load time for a global audience?

**Say this:** "For a global audience the enemies are distance and device quality. A page
that loads in one second near the server can take five on another continent on a
mid-range phone. So I work on five things. Bring the bytes closer: a CDN for static files
and for any HTML that can be cached, and rendering or APIs in more than one region. Send
fewer bytes: code splitting, Brotli compression, modern image formats in the right size.
Make fewer round trips: HTTP/2 or HTTP/3, `preconnect`, no redirect chains. Cache hard:
hashed files cached for a year, and stale-while-revalidate for data. Show something
early: server rendering or static generation with streaming. And I measure with real-user
data split by country, device and connection, because a test from my own office hides the
problem."

| Layer | Technique | What it improves |
|---|---|---|
| Distance | CDN for assets and cacheable HTML, edge or regional rendering, APIs in several regions | Time to first byte far from the origin |
| Size | Route-level code splitting, tree shaking, Brotli, WebP or AVIF, responsive images | Download time on slow networks |
| Round trips | HTTP/2 or HTTP/3, `preconnect`, inlined critical CSS, no redirects, fewer third-party hosts | Latency, which is multiplied by distance |
| Caching | Immutable hashed assets, `stale-while-revalidate`, a service worker for repeat visits | Repeat visits, and load on the origin |
| First render | Static generation or server rendering, streaming, skeletons | When the user first sees content |
| Fonts | Self-hosted, subsetted, `font-display: swap`, preloaded | Text appears sooner and does not jump |
| Third-party scripts | Load after the page is usable, or remove | Main-thread time on slow phones |
| Low-end devices | Less JavaScript, lighter pages when the connection is slow or data saver is on | INP as well as load time |

**Tricky follow-ups**

- **How do you know which countries are slow?** Real-user monitoring of TTFB and LCP at
  the 75th percentile, grouped by country and connection type. Then reproduce with a tool
  that tests from that region.
- **Personal pages cannot be cached on a CDN.** Cache the static shell and the assets,
  and fetch the personal part separately, or render at the edge close to the user.
- **TTFB is fine but LCP is slow.** The delay is in the browser: a large image, blocking
  CSS or JavaScript, or a slow device.
- **Translations for twenty languages.** Load only the user's language, as its own chunk.
- **Is a CDN enough?** It fixes distance for static files. It does nothing for a large
  JavaScript bundle running on a slow phone.
- **Images.** An image CDN that resizes and converts per device usually gives the largest
  single saving.

Related: caching headers in W10, image optimisation in [R27](08-react-more.md), and
performance at scale in [system design D9](system-design/03-architecture-questions.md).

---

### W19. A component breaks when you upgrade a library version. How do you manage dependencies?

**Say this:** "First I get unblocked: I check the lock file diff to confirm which package
changed, go back to the last good version, and then read that library's changelog and
migration notes to fix it properly on a branch. Then the process, so it is not a
surprise next time. The lock file is committed, and CI installs exactly from it, so a
version changes only when someone chooses to change it. Updates happen often and in
small steps, ideally one library per pull request from a bot such as Renovate or
Dependabot, with its changelog attached. Tests, type checking and a build run on every
one of those pull requests. Major versions are upgraded on purpose, with time set aside.
And third-party components are wrapped in my own components, so a breaking change is
fixed in one file instead of fifty."

| Range in `package.json` | Versions it allows | Meaning |
|---|---|---|
| `1.4.2` | Exactly 1.4.2 | Pinned |
| `~1.4.2` | 1.4.2 up to, not including, 1.5.0 | Patch releases only |
| `^1.4.2` | 1.4.2 up to, not including, 2.0.0 | Minor and patch releases. The npm default. |
| `^0.4.2` | 0.4.2 up to, not including, 0.5.0 | Before 1.0, a minor release may break things |

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "date-picker-lib": "~3.4.1"
  },
  "overrides": {
    "some-nested-package": "2.1.4"
  }
}
```

`overrides` (called `resolutions` in Yarn) forces the version of a package that another
dependency pulls in.

| Problem | Practice |
|---|---|
| Versions differ between machines and CI | Commit the lock file. Install with `npm ci`. |
| A big, risky upgrade after a year of neglect | Small, frequent updates by a bot, one library per pull request |
| A break is found only in production | Tests, type check, build and visual tests on every update |
| A major version with breaking changes | Read the migration guide, use its codemod, upgrade on a branch |
| A library's API is used directly in fifty files | Wrap it in your own component or module |
| A nested dependency broke, not one you chose | `npm ls <package>` to see who brings it, then `overrides` |
| A security advisory | `npm audit`, and patch quickly. Small steps make this easy. |
| Too many dependencies | Check size, maintenance and licence before adding one. Remove unused ones. |

**Tricky follow-ups**

- **It was only a minor version. Why did it break?** Semantic versioning is a promise by
  the author, not a guarantee. That is what the lock file and the tests are for.
- **How do you find which update caused it?** Compare the lock file with the last working
  commit. With many changes, use `git bisect`.
- **Peer dependency conflicts.** The library needs a different version of React than the
  app has. Upgrade them together, or wait for a compatible release. Forcing the install
  hides the problem.
- **"Invalid hook call" after an install.** Two copies of React ended up in the bundle.
  `npm ls react` shows which package brought the second one.
- **Should an application pin exact versions?** The lock file already pins everything
  that is installed. Ranges in `package.json` only matter when the lock file is updated.
- **Upgrade now or later?** Later costs more: the gap grows, and several breaking changes
  arrive at once.
- **How do you roll back?** Revert the commit that changed `package.json` and the lock
  file, and redeploy.

---

### W20. A critical UI feature is failing during peak traffic. How do you mitigate the issue?

**Say this:** "Mitigate first, find the root cause second. First I size it: who is
affected, since when, and what changed, a deploy, a flag, or only the traffic. Then I
pull the fastest safe lever. If a release caused it, roll back. If the feature has a
flag, switch it off. Otherwise degrade gracefully: show a simpler version, cached data,
or an honest 'temporarily unavailable' message for that one feature while the rest of the
page keeps working. At the same time I stop the frontend making it worse: no aggressive
retries, pause polling, serve cached data. I tell users with a banner, and the team in
the incident channel. When it is stable, we find the cause, fix it, and write down what
to change. The real answer is preparation: a feature can only be switched off or fail
alone if it was built with flags, error boundaries, timeouts and fallbacks."

| Lever | How fast | When to use it |
|---|---|---|
| Roll back the last release | Minutes | The failure started with a deploy |
| Feature flag or kill switch | Seconds | The feature can be turned off without a deploy |
| Graceful degradation | Already built in | Show cached or simpler content instead of an error |
| Shed load from the client | Seconds to minutes, by configuration | Back off retries, pause polling and prefetching, lengthen cache times |
| Serve from cache or CDN | Minutes | The data can be slightly old |
| Queue and retry later | Already built in | Writes that do not need an instant answer |
| Waiting room | Minutes, if prepared | Demand is far above capacity, for example a sale |
| Scale the backend | Minutes or more | The real fix when capacity is the cause |

A circuit breaker is the piece of this that lives in frontend code. After a few failures
it stops calling the failing service for a while and uses a fallback:

```js
function createCircuitBreaker(request, { failureLimit, cooldownMs, fallback }) {
  let failures = 0;
  let openedAt = 0;

  return async function call(...args) {
    const isOpen = failures >= failureLimit && Date.now() - openedAt < cooldownMs;
    if (isOpen) return fallback(...args);                  // do not even try: give the service room to recover
    try {
      const result = await request(...args);
      failures = 0;                                        // a success closes the circuit again
      return result;
    } catch {
      failures++;
      if (failures >= failureLimit) openedAt = Date.now(); // too many failures: open the circuit
      return fallback(...args);
    }
  };
}

let serverCalls = 0;
let serverHealthy = false;
const getRecommendations = async () => {
  serverCalls++;
  if (!serverHealthy) throw new Error('503 Service Unavailable');
  return ['live recommendations'];
};

const safeRecommendations = createCircuitBreaker(getRecommendations, {
  failureLimit: 3,
  cooldownMs: 50,
  fallback: () => ['cached bestsellers'],
});

(async () => {
  let last;
  for (let i = 0; i < 10; i++) last = await safeRecommendations();     // the service is down
  console.log(last, serverCalls);
  serverHealthy = true;
  await new Promise(resolve => setTimeout(resolve, 60));               // the cooldown passes and the service recovers
  console.log(await safeRecommendations(), serverCalls);
})();
// ['cached bestsellers'] 3
// ['live recommendations'] 4
```

Ten requests were made while the service was down. Only three reached it, and every user
still saw something.

**Tricky follow-ups**

- **There is no feature flag for it.** Roll back, or ship a small hotfix that hides the
  feature. Then add a flag afterwards.
- **Why can retries make an outage worse?** Every failed request is sent again, so the
  load multiplies exactly when the service is weakest. Use backoff with jitter, and a
  circuit breaker.
- **Why does it fail only at peak?** Timeouts, rate limits, a cache that expires for
  everyone at once, or a race that only appears under load.
- **What should the user see?** The rest of the page working, a clear message for the
  broken part, and nothing they typed lost.
- **A payment or order was in progress.** Never retry it blindly. Use an idempotency key
  (see W11) and show the real status.
- **How would you have known before users complained?** Alerts on the error rate and
  latency of that feature. See W7.
- **How do you prepare for a known peak?** Load tests, a rehearsal of the kill switches,
  a freeze on risky releases, and someone on call.

Related: one failing widget in [R37](08-react-more.md), and reconnect storms in W12.

---

### W21. How would you implement A/B testing without affecting current users?

**Say this:** "An A/B test shows a new variant to a random share of users and compares a
metric with the control group. To avoid affecting everyone else: the current experience
stays the default, and the variant sits behind a flag that starts at a small percentage.
Assignment is deterministic, a hash of a stable user id and the experiment name, so a
user sees the same variant on every visit. I assign on the server or at the edge where
possible, so the page does not flash the old version first. The variant's code is
lazy-loaded, so users in the control group do not download it. I track errors and
performance per variant, with a switch to stop the test at once. When it ends, the losing
code is deleted."

```js
// A small, stable hash (FNV-1a). The same text always gives the same number.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function getVariant(userId, experiment, percentInTest) {
  const bucket = hash(`${experiment}:${userId}`) % 100;        // 0 to 99, fixed for this user and this experiment
  return bucket < percentInTest ? 'new-checkout' : 'control';
}

getVariant('user-42', 'checkout-v2', 10) === getVariant('user-42', 'checkout-v2', 10);   // true   (the same on every visit)
getVariant('user-42', 'checkout-v2', 0);                       // 'control'        (at 0% nobody is affected)
getVariant('user-42', 'checkout-v2', 100);                     // 'new-checkout'

const users = Array.from({ length: 10_000 }, (_, index) => `user-${index}`);
const inTest = users.filter(id => getVariant(id, 'checkout-v2', 10) === 'new-checkout');
inTest.length > 800 && inTest.length < 1200;                   // true   (about 10% of users)

// Raising the percentage only adds users. Nobody already in the test is moved out of it.
inTest.every(id => getVariant(id, 'checkout-v2', 25) === 'new-checkout');                // true
```

In React:

```tsx
const NewCheckout = lazy(() => import('./NewCheckout'));      // downloaded only by users in the variant

function Checkout() {
  const variant = useExperiment('checkout-v2');               // decided on the server and passed down through a provider

  useEffect(() => {
    track('experiment_viewed', { experiment: 'checkout-v2', variant });   // count a user only when they really saw it
  }, [variant]);

  return variant === 'new-checkout' ? (
    <Suspense fallback={<CheckoutSkeleton />}>
      <NewCheckout />
    </Suspense>
  ) : (
    <CurrentCheckout />
  );
}
```

| Risk to current users | How it is avoided |
|---|---|
| Everyone gets the new version by accident | The control is the default. The variant needs an explicit assignment. |
| A user sees a different version on each visit | Deterministic bucketing from a stable id |
| The old page flashes before the new one | Assign on the server or at the edge, not after the page loads |
| Control users download unused code | Lazy-load the variant |
| The variant is broken or slow | Start at 1 to 5%, monitor errors and Web Vitals per variant, keep a kill switch |
| A cached page serves the wrong variant | Include the variant in the cache key, or assign at the edge |
| Old experiment code piles up | Delete the losing branch and the flag when the test ends |

**Tricky follow-ups**

- **Users who are not logged in.** Use a random id stored in a first-party cookie. It
  will not follow them to another device.
- **A/B test vs feature flag vs canary release.** A feature flag turns code on or off. A
  canary release sends a small share of traffic to a new build to check that it is
  safe. An A/B test compares two versions to see which performs better.
- **When do you stop the test?** When the planned sample size is reached. Stopping at the
  first good-looking number gives false results.
- **Two experiments on the same page.** Hash each with its own experiment name so the
  groups are independent, or make the experiments mutually exclusive.
- **Server rendering.** The server and the browser must agree on the variant, or
  hydration fails. Decide once on the server and pass it down.
- **What else do you watch?** Guardrail metrics: the test must not improve clicks while
  making errors, speed or revenue worse.
- **Consent.** Experiment tracking may count as analytics, so respect the user's privacy
  choices.

---

Next: [More coding questions](10-coding-more.md)
