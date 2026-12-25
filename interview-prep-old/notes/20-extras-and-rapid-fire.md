# 20 — Extras every web developer should know + rapid-fire review

## 1. Web security essentials

| Threat | What it is | Defenses |
|---|---|---|
| **XSS** (cross-site scripting) | Attacker's script runs in your page (stored, reflected, DOM-based) | Escape output (React escapes `{text}` by default), avoid `innerHTML`/`dangerouslySetInnerHTML` or sanitize with DOMPurify, validate URLs (block `javascript:`), **CSP**, Trusted Types |
| **CSRF** | Another site makes the user's browser send an authenticated request | `SameSite` cookies, CSRF tokens for state-changing requests, check `Origin` |
| Clickjacking | Your page framed invisibly and clicked | `Content-Security-Policy: frame-ancestors 'self'` (or `X-Frame-Options`) |
| Token theft | Tokens in JS-readable storage stolen via XSS | `HttpOnly` cookies, short-lived tokens, refresh rotation |
| Open redirect | `?next=https://evil.com` used for phishing | Allow-list redirect targets |
| `postMessage` abuse | Messages from any origin trusted | Always check `event.origin`; specify `targetOrigin` when sending |
| Supply chain | Malicious/compromised npm packages or CDN scripts | Lockfiles, audits, minimal deps, **SRI** for third-party scripts, review installs |
| Secrets in bundle | API keys shipped to users | Keep secrets server-side (BFF) |
| CORS misconfig | `Access-Control-Allow-Origin` reflecting any origin with credentials | Strict allow-list on the server |

```jsx
// Dangerous unless sanitized
<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(userHtml) }} />

// React escapes text, but NOT URLs — validate protocols
const safeHref = /^https?:\/\//i.test(url) ? url : '#';
<a href={safeHref}>Profile</a>
```

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-r4nd0m'; object-src 'none';
  base-uri 'self'; frame-ancestors 'self'; img-src 'self' data: https://images.example.com
```

```html
<script src="https://cdn.example.com/lib.js"
        integrity="sha384-…" crossorigin="anonymous"></script>   <!-- SRI -->
```

## 2. Accessibility (a11y) essentials

1. **Semantic HTML first**: `<button>`, `<a href>`, `<nav>`, `<main>`, `<label>`,
   headings in order. A `<div onClick>` is not a button (no keyboard, no role).
2. **Keyboard**: everything works with Tab/Shift+Tab/Enter/Space/Escape/arrows; visible
   focus styles; no keyboard traps.
3. **Focus management**: move focus into dialogs and back to the trigger on close;
   on SPA route change, move focus to the new page heading or announce it.
4. **Names and labels**: every input has a label; icon buttons have `aria-label`;
   images have meaningful `alt` (or `alt=""` if decorative).
5. **ARIA rules**: no ARIA is better than bad ARIA; use it to fill gaps
   (`aria-expanded`, `aria-live`, `aria-describedby`), not to replace native elements.
6. **Color and motion**: contrast ≥ 4.5:1 for normal text; don't rely on color alone;
   respect `prefers-reduced-motion`.
7. **Dynamic updates**: `aria-live="polite"` / `role="status"` for toasts and async results.
8. **Test**: axe/Lighthouse, keyboard-only pass, a screen reader (NVDA, VoiceOver).

## 3. Service workers and PWAs

A **service worker** is a script that sits between your page and the network: it can
serve cached responses (offline), handle push notifications and background sync. It
has no DOM and can be stopped any time.

```mermaid
stateDiagram-v2
  [*] --> installing: register('/sw.js')
  installing --> installed: install event (pre-cache app shell)
  installed --> activating: no old SW controlling pages (or skipWaiting)
  activating --> activated: activate event (clean old caches)
  activated --> [*]: fetch / push / sync events
```

| Caching strategy | Behavior | Use for |
|---|---|---|
| Cache first | Cache, fall back to network | Hashed static assets, fonts |
| Network first | Network, fall back to cache | HTML, frequently changing data |
| **Stale-while-revalidate** | Return cache immediately, update cache in background | Avatars, non-critical API data |
| Network only / cache only | As named | Payments / pre-cached shell |

```js
// main.js
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}

// sw.js — stale-while-revalidate for API GET requests
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !new URL(request.url).pathname.startsWith('/api/')) return;

  event.respondWith((async () => {
    const cache = await caches.open('api-v1');
    const cached = await cache.match(request);
    const network = fetch(request)
      .then(async response => {
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })
      .catch(() => cached ?? Response.error());
    event.waitUntil(network);            // keep the worker alive until the cache update finishes
    return cached ?? network;
  })());
});
```

A **PWA** = HTTPS + web app manifest (`name`, icons, `display: standalone`) + service
worker. Installable, can work offline. In practice use **Workbox** or your framework's
plugin rather than hand-written caching.

## 4. Web Workers for heavy work

```js
// main.js
const worker = new Worker(new URL('./csv.worker.js', import.meta.url), { type: 'module' });
worker.postMessage(fileText);
worker.onmessage = event => renderRows(event.data);   // UI stays responsive meanwhile

// csv.worker.js
self.onmessage = event => {
  const rows = event.data.split('\n').map(line => line.split(','));
  self.postMessage(rows);
};
```

Data is copied (structured clone) unless transferred (`postMessage(buffer, [buffer])`).
Libraries like Comlink make workers feel like async function calls.

## 5. CSS essentials that come up in JS interviews

| Topic | Key point |
|---|---|
| Box model | `content + padding + border + margin`; use `box-sizing: border-box` |
| Specificity | inline > id > class/attribute/pseudo-class > element; `!important` overrides; `@layer` controls cascade order |
| Flexbox vs Grid | Flex = one dimension (row or column); Grid = two dimensions |
| Positioning | `relative`, `absolute` (to nearest positioned ancestor), `fixed`, `sticky` |
| Stacking context | Created by `position` + `z-index`, `opacity < 1`, `transform`, etc.; `z-index` only competes within the same context |
| Responsive | `rem`, `%`, `clamp()`, media queries, **container queries** (`@container`) |
| Modern selectors | `:has()` (parent selector), `:is()`, `:where()` (zero specificity), `:focus-visible` |
| Custom properties | `--brand: #0a7;` runtime theming, inherited |
| Styling approaches | CSS Modules (scoped), utility-first (Tailwind), zero-runtime CSS-in-JS; runtime CSS-in-JS costs performance and fits poorly with Server Components |

## 6. Testing map

| Level | Tools | Focus |
|---|---|---|
| Unit | Vitest / Jest | Pure functions, reducers, hooks |
| Component | Testing Library | Behavior users see; query by role/label, not class names |
| Network mocking | MSW | Realistic API responses at the network layer |
| E2E | Playwright | Critical journeys in real browsers |
| Visual / a11y | Storybook + visual diff, axe | Regressions, accessibility |

More: [question-bank/06-testing.md](../question-bank/06-testing.md).

## 7. DevTools you should be able to drive

- **Performance panel**: record an interaction, find long tasks, read the flame chart,
  spot forced reflows (purple "Layout" with warnings).
- **Network**: waterfall, throttling, disable cache, request initiator, block requests.
- **Memory**: heap snapshots, comparison view, detached DOM nodes.
- **Lighthouse**: lab audit for performance, a11y, SEO, best practices.
- **Coverage**: unused JS/CSS per file.
- **React DevTools Profiler**: why did this render, commit durations.
- Breakpoints: conditional, logpoints, XHR/fetch, DOM mutation, event listener.

## 8. SEO basics

Server-rendered or static HTML for public pages; unique `<title>` and meta description;
canonical URLs; Open Graph/Twitter tags for link previews; semantic headings; sitemap
and `robots.txt`; structured data (JSON-LD); good Core Web Vitals; meaningful URLs.

## 9. Rapid-fire review (answer in one breath)

**Browser and engine**

1. *Compiled or interpreted?* — Both: parsed to bytecode and interpreted; hot code is JIT-compiled to machine code (and can deoptimize).
2. *Why is the main thread precious?* — JS, style, layout and paint share it; long tasks block input and frames.
3. *async vs defer?* — Both download in parallel; async runs when ready (unordered), defer runs after parsing in order.
4. *Reflow vs repaint?* — Reflow recomputes geometry (expensive); repaint redraws pixels; transform/opacity can skip both (composite only).
5. *Why is CSS render-blocking?* — To avoid painting unstyled content; it also delays later classic scripts.

**Execution and scheduling**

6. *Event loop in one line?* — Run one task, drain all microtasks, maybe render, repeat.
7. *Task vs microtask?* — Microtasks (promise reactions, `queueMicrotask`) run right after the current task and before rendering; tasks (timers, events) one per loop turn.
8. *Why isn't `setTimeout(fn, 0)` immediate?* — It's a task queued after current work and microtasks; nested timers are clamped to ≥4 ms; background tabs are throttled.
9. *Where does rAF run?* — Before the next paint, once per frame.
10. *What is batching?* — Grouping multiple updates into one flush (DOM rendering per frame, microtask batches, React automatic batching).

**Language**

11. *Closure?* — A function plus the variables of the scope where it was created.
12. *Hoisting?* — Bindings created before execution: `var` → `undefined`, functions initialized, `let/const/class` in the TDZ.
13. *`this` rules?* — `new` > explicit (`call/apply/bind`) > implicit (`obj.fn()`) > default; arrows are lexical.
14. *Primitive vs object?* — Primitives are immutable values compared by value; objects are mutable and compared/passed by reference.
15. *`==` vs `===`?* — `==` coerces types; `===` doesn't. `Object.is` also distinguishes `NaN` and `-0`.
16. *Shallow vs deep copy?* — Shallow copies the top level and shares nested objects; deep copies everything (`structuredClone`).
17. *Map vs Object?* — Map: any key type, insertion order, `size`, optimized for frequent add/delete.
18. *WeakMap?* — Object keys held weakly — entries disappear when the key is garbage collected.
19. *Prototype chain?* — Property lookup follows `[[Prototype]]` links until `null`.
20. *Class vs constructor function?* — Classes are syntax over prototypes plus strict mode, non-enumerable methods, required `new`, private fields.
21. *Pure function?* — Same input → same output, no side effects.
22. *Debounce vs throttle?* — Debounce waits for quiet; throttle limits frequency.
23. *Promise.all vs allSettled vs race vs any?* — All succeed / all settle / first settles / first succeeds.
24. *What does an async function return?* — Always a promise.
25. *Generator?* — A function that pauses at `yield` and returns an iterator.
26. *Polyfill vs transpile?* — Polyfills add missing APIs at runtime; transpilers rewrite syntax at build time.

**DOM and browser APIs**

27. *Event delegation?* — One listener on a parent handles events from children via bubbling + `closest()`.
28. *`preventDefault` vs `stopPropagation`?* — Cancel the browser's default action vs stop the event travelling to other elements.
29. *localStorage vs sessionStorage vs cookie?* — Persistent per origin / per tab / sent to the server with requests (can be `HttpOnly`).
30. *Requirements for camera access?* — Secure context, user permission (ideally requested from a user action), allowed by Permissions-Policy in iframes.

**React and apps**

31. *Virtual DOM?* — A lightweight description of the UI; React diffs new vs old to compute minimal DOM changes.
32. *Why keys?* — Stable identity for list items so state and DOM stay with the right item.
33. *What triggers a re-render?* — State change, parent re-render, context change, subscribed store change.
34. *`useEffect` vs `useLayoutEffect`?* — After paint vs before paint (blocking).
35. *Context vs Redux/Zustand?* — Context passes values down (all consumers re-render); stores offer selector-based subscriptions, middleware and devtools.
36. *Server state vs client state?* — Server state is a cache of remote data (use a query library); client state is owned by the UI.
37. *SPA vs MPA?* — Client-side routing without document reloads vs a new HTML document per navigation.
38. *Why does refreshing an SPA route 404?* — The server has no file at that path; configure a fallback to `index.html`.
39. *CSR vs SSR vs SSG?* — Render in browser / per request on server / at build time.
40. *Hydration?* — Attaching React's event handlers and state to server-rendered HTML.
41. *SSE vs WebSocket?* — One-way server push over HTTP with auto-reconnect vs two-way persistent connection.
42. *Who enforces CORS?* — The browser; the server opts in with headers.
43. *XSS in React?* — Text is escaped; risks are `dangerouslySetInnerHTML`, unsafe URLs, and third-party scripts — add CSP.
44. *When micro-frontends?* — Many teams needing independent deploys on distinct domains; otherwise a modular monolith.
45. *Why share React as a singleton in Module Federation?* — Two copies break hooks/context and waste bytes.
46. *LCP / INP / CLS?* — Loading (≤2.5 s), responsiveness (≤200 ms), visual stability (≤0.1).
47. *Caching hashed assets?* — `max-age=31536000, immutable`; `index.html` with `no-cache`.
48. *Web Worker vs Service Worker?* — Background computation for a page vs network proxy/offline/push for the origin.
49. *How do you measure production performance?* — RUM (web-vitals), error tracking, dashboards per release.
50. *Biggest lever for performance?* — Ship and execute less JavaScript.

## 10. "How much do you know about JavaScript internals?" — a 60-second answer

> "JavaScript is executed by an engine like V8 inside a host such as the browser.
> V8 parses source into an AST, Ignition runs bytecode and collects type feedback, and
> hot functions are optimized by tiered compilers up to TurboFan — which deoptimize if
> their type assumptions break. Objects get hidden classes, so consistent shapes keep
> property access fast via inline caches. Memory is managed by a generational
> garbage collector based on reachability.
>
> Each function call creates an execution context with a lexical environment — that
> explains hoisting, the TDZ, scope chains and closures — and a `this` binding decided
> by how the function is called. Code runs to completion on a single call stack; the
> host provides async APIs, and the event loop runs one task, drains the microtask
> queue — promises and await continuations — and then gives the browser a chance to
> render. That model is why I break up long tasks, why promise callbacks beat
> timeouts, and why React batches updates and schedules rendering in small slices."

## 11. Where to go next

- Re-test yourself with the interview checks on each page.
- Practice: [polyfill drills](../drills/polyfills.js), [output prediction](../drills/output-prediction.md),
  [machine coding](../machine-coding/README.md), [question bank](../question-bank/01-javascript.md).
- Final checklist: [FINAL-REVISION.md](../FINAL-REVISION.md).

Previous: [19 — Build, deploy and scale](19-build-deploy-and-scale.md) · Back to [index](README.md)
