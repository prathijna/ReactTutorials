# Web Fundamentals: Performance, Security, Accessibility, CSS

## 1. Browser rendering

**Q: Critical rendering path.**
HTML → DOM, CSS → CSSOM, combine → render tree → **layout** (geometry) →
**paint** (pixels) → **composite** (layers to screen). Scripts block parsing
unless `defer`/`async`; CSS blocks rendering.

**Q: Reflow vs repaint vs composite.**
Layout recalculates geometry after changes such as width or font-size. Reading
`offsetHeight` can force layout if geometry is dirty; not every read does so.
Color and box-shadow changes generally require paint. `transform` and `opacity`
can be compositor-only on suitable layers, but this is not guaranteed; profile.

**Q: Layout thrashing.**
Interleaving DOM reads and writes in a loop forces synchronous layout each
iteration when layout is invalidated. Batch reads before writes.
`requestAnimationFrame` (rAF) aligns work before a paint; it does not prevent
thrashing if its callback still interleaves reads and writes.

**Q: `defer` vs `async`.**
`async` executes as soon as downloaded, order not guaranteed — analytics.
`defer` executes after parsing, in order — app code.

---

## 2. Performance

**Q: Core Web Vitals.**
- **LCP** ≤ 2.5s — largest content paint. Fix: server response time, preload the
  hero image, eliminate render-blocking CSS/JS, use a CDN, modern image formats.
- **INP** ≤ 200ms — interaction to next paint (replaced FID). Fix: break up long
  tasks, yield with `scheduler.yield()` where supported (with a fallback), and
  move CPU-heavy work to a Web Worker. `useTransition` marks non-urgent React
  updates; it does not offload synchronous computation. Debounce expensive
  follow-up work, not immediate input feedback. Heavy rAF callbacks delay paint
  and can worsen INP; rAF is neither background work nor a guaranteed yield.
- **CLS** ≤ 0.1 — layout shift. Fix: width/height or `aspect-ratio` on media,
  reserve ad/banner space, `font-display: optional/swap` with size-adjust.

These are good-experience thresholds assessed at the 75th percentile of field
visits, not personal project results. Lighthouse is a lab diagnostic, not a
replacement for field INP or other real-user measurements.

**Q: How would you cut a 3 MB bundle?**
1. Analyse (`webpack-bundle-analyzer`).
2. Route-level code splitting; lazy-load heavy widgets (charts, grid, editors).
3. Replace heavy deps (moment → date-fns/Temporal; lodash → per-method imports).
4. Tree-shaking: ESM builds and accurate `sideEffects` metadata; preserve CSS
  and other side-effectful imports rather than blindly setting `false`.
5. Deduplicate libraries; shared MFE singletons only if the runtime supports
  them. A host shell alone does not imply Module Federation.
6. Compress with Brotli; split vendor chunks by cache stability.
7. Defer polyfills with differential serving.

**Q: Caching layers.**
Browser cache (`Cache-Control: max-age`, `immutable` for hashed assets),
revalidation (`ETag`/`If-None-Match`, `Last-Modified`),
`stale-while-revalidate`, CDN edge caching, service worker
(cache-first for static, network-first for API, SWR for semi-fresh).
These are strategies, not universal defaults: sensitive financial/user data may
need `no-store`; never share-cache personalized responses or retain another
user's data across logout/account changes.

**Q: Image optimization.**
`srcset` + `sizes` for responsive, AVIF/WebP with fallback, lazy loading below
the fold (not the LCP image),
`fetchpriority="high"` on the LCP image, explicit dimensions to avoid CLS, CDN
transforms.

**Q: How do you measure in production?**
RUM via `web-vitals` library → analytics; Lighthouse CI in the pipeline with
budgets; `PerformanceObserver` for long tasks; source-mapped error tracking.

---

## 3. Security (OWASP-flavoured)

**Q: XSS types and defences.**
Stored, reflected, DOM-based. React escapes text by default, not every dangerous
context. Avoid unsafe HTML/JS sinks; sanitize intentionally supported HTML with
DOMPurify and validate URL schemes. Add a nonce/hash-based CSP tailored to the
app, avoiding unsafe script execution. A `'self'` allowlist alone is not a strict
CSP, and CSP is defence in depth, not a substitute for safe rendering.

**Q: CSRF.**
Attacker induces requests carrying ambient credentials, usually cookies.
Use session-bound CSRF tokens and server-side Origin validation for unsafe
requests, with `SameSite` as defence in depth. Lax allows cookies on some
top-level navigations, so GET must not mutate state; same-site is not same-origin.
Cross-site iframe/SSO needs may require `SameSite=None; Secure` and explicit
CSRF protection (browser third-party-cookie restrictions still apply).
An explicitly attached bearer header reduces classic CSRF exposure because
another site cannot normally supply it, but does not solve XSS; cookie-based
refresh/login endpoints still need protection. CORS alone is not a CSRF defence.

**Q: Where do you store tokens?**
Choose based on the architecture and threat model, not a universal rule.
A BFF can keep downstream tokens server-side and use an `HttpOnly`, `Secure`,
appropriately scoped `SameSite` session cookie. HttpOnly prevents direct JS
cookie reads, not an XSS payload making authenticated requests or reading data.
`localStorage` exposes tokens to injected scripts. A short-lived in-memory access
token plus HttpOnly refresh cookie is another design, not an XSS-proof one;
consider reloads, refresh rotation, revocation and CSRF on cookie endpoints.

**Q: CORS.**
A browser-enforced policy. Non-simple requests trigger an `OPTIONS` preflight;
the server must return `Access-Control-Allow-Origin` (not `*` with credentials),
`-Methods`, `-Headers`, `-Credentials`. CORS protects the user, not the server —
it is not authorization.

**Q: Authentication vs authorization; 401 vs 403?**
Authentication establishes identity; authorization decides what that identity
may do. 401 means missing/invalid authentication; refresh once only where
supported, then reauthenticate without a retry loop. 403 means access refused;
do not assume refreshing grants permission. UI permission gates improve UX but
are not a security boundary: enforce action, object and field access server-side
and do not send forbidden fields merely to hide them in the grid.

**Q: How do you secure shell/iframe `postMessage`?**
Send to an exact trusted `targetOrigin`, not `'*'` for sensitive messages.
On receipt validate `event.origin`, expected `event.source`, and payload schema
and action allowlist. Avoid passing tokens; messages cannot replace API
authorization. Account explicitly for trusted origins in each environment.

**Q: Other must-mentions.**
Clickjacking → `X-Frame-Options: DENY` / `frame-ancestors`. Dependency supply
chain → lockfiles, `npm audit`, Dependabot, integrity hashes/SRI. Secrets never
in the bundle — anything shipped to the browser is public. Rate limiting and
input validation on the BFF. `rel="noopener noreferrer"` on `target="_blank"`.

---

## 4. Accessibility

**Q: Checklist for a component.**
Semantic element first (`<button>`, not `<div onClick>`); accessible name
(`<label for>`, `aria-label`, `aria-labelledby`); keyboard operable (Tab, Enter,
Space, Esc, arrow keys for composite widgets); visible focus ring; correct
roles/states (`aria-expanded`, `aria-selected`, `aria-invalid`); live regions
(`aria-live="polite"`) for async updates; 4.5:1 contrast; respects
`prefers-reduced-motion`.

**Q: Modal accessibility.**
`role="dialog" aria-modal="true"`, labelled by its title, focus moved into the
dialog on open, **focus trapped** while open, Esc closes, focus restored to the
trigger on close, background content made inert. `aria-hidden` alone does not
prevent keyboard focus or clicks; never hide a subtree that still contains focus.

**Q: First rule of ARIA.**
Don't use ARIA if a native element does the job. Bad ARIA is worse than none.

**Q: Testing a11y.**
`eslint-plugin-jsx-a11y`, `axe-core` / `jest-axe` in component tests, Lighthouse,
keyboard-only pass, and an actual screen reader (NVDA on Windows).

---

## 5. CSS

- **Cascade / specificity**: relevance, origin/importance and cascade layers
  come before specificity; scoping proximity (when applicable), then source
  order break later ties. Selector specificity is a lexicographic tuple
  `(IDs, classes/attributes/pseudo-classes, types/pseudo-elements)`, not decimal
  points: ten classes cannot beat one ID. Inline declarations have special
  precedence among author styles, not a literal score of 1000. `!important`
  changes cascade priority, not specificity; important layer order reverses,
  and transitions can outrank important declarations. `:where()` is zero;
  `:is()`, `:not()` and `:has()` take their most specific argument.
- **Stacking context** created by `position` + `z-index`, `opacity < 1`, `transform`, `filter`, `will-change`, `isolation: isolate`. Explains "my z-index: 9999 doesn't work".
- **Flexbox vs Grid**: flex is one-dimensional content-driven distribution; grid is two-dimensional layout-driven placement. Grid for page layout, flex for component internals.
- **Box model**: always `box-sizing: border-box`.
- **Margin collapse**: adjacent vertical margins merge; prevented by padding, border, flex/grid context.
- **`position: sticky`** needs an inset on the relevant axis (`top: 0`) and room
  to move inside its containing block. It uses the nearest ancestor scrollport
  (or viewport). `overflow: auto/scroll/hidden` can establish that ancestor even
  if it never visibly scrolls, making sticky appear broken; hidden is not an
  absolute prohibition. Check computed overflow on both axes and flex/grid
  stretch or height constraints. `overflow: clip` does not create a scroll
  container, but can still clip content.
- **Container queries** `@container` — component-level responsiveness, better than viewport media queries for design systems.
- **Logical properties** (`margin-inline`, `padding-block`) for RTL support.
- **CSS-in-JS vs Modules vs Tailwind**: runtime style generation has JS cost;
  extraction-based variants differ. Modules/Tailwind typically generate static
  CSS. Compare theming, bundle cost, SSR/RSC compatibility and team conventions;
  there is no universally correct choice for a bank design system.
- **`content-visibility: auto`** to skip rendering off-screen sections.

---

## 6. Networking

- **HTTP/2**: multiplexing and header compression; server push is largely
  unsupported in browsers. Domain sharding is usually unnecessary; balance
  request overhead, caching and code splitting rather than making one bundle.
- **HTTP/3 / QUIC**: avoids TCP head-of-line blocking between streams, not all
  delays or within-stream ordering; handshake benefits depend on connection state.
- **REST vs GraphQL**: GraphQL can reduce over/under-fetching but adds caching,
  N+1 and schema-governance concerns. A BFF can aggregate either kind of API.
- **Real-time trade-offs**: polling is often sufficient for infrequent updates;
  SSE supports server-to-client events plus HTTP commands; WebSocket supports
  bidirectional streams but needs reconnect, resync, heartbeat and flow control.
  Choose by latency, direction, infrastructure and operational cost, not a
  universal upgrade ladder. HTTP remains useful for snapshots and auditable,
  idempotent commands even when updates use WebSocket. Use sequence numbers,
  bounded queues and safe coalescing; rAF only schedules small visual batches
  and may pause in hidden tabs, so correctness cannot depend on it.
