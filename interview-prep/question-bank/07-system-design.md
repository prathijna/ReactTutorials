# Frontend System Design

These are hypothetical design exercises, not claims about systems you built.
State assumptions and separate personal contributions from proposed designs.

## The framework (use this every time — ~45 min)

| Phase | Time | What you do |
|---|---|---|
| 1. Requirements | 5 min | Functional + non-functional. Ask, don't assume. |
| 2. Scope & MVP | 2 min | State what you will and won't design. |
| 3. Architecture | 8 min | Boxes: client, BFF, services, CDN, cache. |
| 4. Data model & API | 8 min | Entities, endpoints, pagination shape. |
| 5. Component design | 8 min | Tree, ownership of state, reusable pieces. |
| 6. Performance | 6 min | Rendering, bundle, network, virtualization. |
| 7. Cross-cutting | 5 min | A11y, i18n, error/empty/loading, security. |
| 8. Trade-offs & wrap | 3 min | Name the alternative you rejected and why. |

**Questions to always ask up front:** scale (users, items, update rate), devices
and browsers, offline requirement, real-time or polling, SEO needed, auth model,
i18n/RTL, accessibility standard, existing design system, team size.

---

## Reusable building blocks (mention these by name)

- **Pagination**: offset is simple but concurrent inserts can shift pages.
       Opaque cursors often encode keyset position; stability requires deterministic
       ordering (including a unique tie-breaker), and sometimes a snapshot contract.
- **List rendering**: windowing/virtualization, dynamic row heights, sticky headers, skeletons.
- **Caching**: in-memory normalized cache, `stale-while-revalidate`, LRU eviction, cache keys by query params.
- **Optimistic UI** with rollback and a reconciliation id.
- **Real-time**: snapshot + delta with a consistent version boundary, sequence
       numbers, dedupe and gap detection → resync. Bounded buffering and safe
       coalescing protect the UI. Small rAF render batches are not a flow-control
       protocol; account for hidden-tab suspension and resume/resnapshot.
- **Offline**: service worker, IndexedDB queue, conflict resolution (last-write-wins vs merge).
- **Resilience**: bounded retries with exponential backoff + jitter for transient
       errors; retry writes only with idempotency guarantees. Timeouts, cancellation,
       graceful degradation and server-side circuit breakers where appropriate.
- **Observability**: RUM web-vitals, error boundary + Sentry, structured logs from the BFF, feature-flag kill switch.

---

## Worked example: News Feed

**Requirements** — infinite feed, text/image/video posts, like/comment,
real-time new-post indicator, mobile + desktop, 10M DAU (illustrative sizing
assumption, not a measured user project scale).

**Architecture**
```
Client (React) ──▶ BFF /feed ──▶ feed-service ──▶ ranking + post store
       │                 └──▶ media CDN
       └── SSE /updates (new-post count; polling fallback)
```

**API**
`GET /feed?cursor=<opaque>&limit=20` → `{ items: Post[], nextCursor }`
Use an opaque cursor over a stable sort key plus unique ID; if ranking changes,
define snapshot/version semantics rather than assuming cursors prevent drift.

**Component tree**
`Feed` (owns cursor + list) → `VirtualList` → `PostCard` (memoized) →
`PostHeader | PostBody | MediaRenderer | ActionBar` → `CommentThread` (lazy).

**State**
Server state in React Query/RTK Query keyed by cursor; UI state (composer open,
expanded comments) local; normalized post entities so a like updates one object
consumed everywhere.

**Performance**
- Virtualize with dynamic measurement; keep a small overscan.
- `IntersectionObserver` sentinel to prefetch the next page *before* the user hits the bottom.
- Images: `srcset`, AVIF, `loading="lazy"`, blurhash placeholder, fixed aspect ratio (CLS).
- Video: `IntersectionObserver` play/pause, `preload="none"`.
- Code-split composer, lightbox, comment editor.
- Optimistic like with rollback; debounce rapid toggles.

**Real-time**
Don't inject posts and shift scroll. Push a count and show a "12 new posts"
pill; prepend only on click with scroll anchoring.

**Cross-cutting**
`role="feed"` + `aria-busy`, keyboard navigation between articles, empty/error
states with retry, sanitize user HTML, i18n number/date formatting.

**Trade-offs**
Keyset-backed cursor over offset reduces page drift, at the cost of easy
jump-to-page. SSE fits a one-way count stream; HTTP handles likes/comments.
Polling may be enough for relaxed freshness requirements. Choose WebSocket
when bidirectional traffic/latency justifies connection lifecycle complexity,
not because it is automatically faster or more scalable than HTTP.

---

## Prompt bank (do 2 per weekend)

1. **Autocomplete/typeahead service** — debounce, abort, cache by prefix, trie on server, ranking, keyboard a11y, min-length, result highlighting.
2. **Design system / component library** — tokens, theming via CSS vars, headless core + styled layer, a11y baked in, semver + changesets, tree-shakeable exports, docs via Storybook, visual regression tests.
3. **Real-time trading dashboard** — choose polling/SSE/WebSocket from update
       needs; snapshot+delta, bounded UI batches, virtualized grid, column preference
       persistence and reconnect/resync. Backend enforces action/object/field
       authorization; hiding columns is UX, not access control.
4. **Micro-frontend platform** — Module Federation vs iframes vs build-time
       packages; sharing dependencies where supported, routing, cross-app events,
       independent deploys, version skew, error boundaries and design tokens.
       *Evolve shell registration does not prove Module Federation; verify the
       loading/isolation mechanism before describing the actual integration.*
5. **Collaborative editor** — CRDT vs OT, presence/cursors, offline queue, undo stack semantics.
6. **File uploader** — chunking, resumable uploads, parallel chunks, progress, retry, drag & drop, client-side validation, virus-scan callback.
7. **Chat app** — pagination upward, scroll anchoring, read receipts, typing indicators, optimistic send with pending state, message dedupe by client id.
8. **E-commerce PDP + cart** — SSR/SEO, image gallery, variant selection, cart persistence, price consistency, checkout abandonment, A/B testing.
9. **Analytics/telemetry SDK** — batching, `sendBeacon`, sampling, PII scrubbing, offline buffer, minimal bundle impact.
10. **Photo gallery / Google Photos** — virtualized justified grid, thumbnail tiers, prefetch neighbours in lightbox, IndexedDB cache.

---

## Micro-frontend cheat sheet (know this cold)

| Approach | Pros | Cons |
|---|---|---|
| Build-time packages | simple, type-safe | no independent deploy |
| iframes | separate browsing context; isolation depends on origin/sandbox | routing/auth/size/a11y pain |
| Module Federation | runtime sharing, independent deploy | version skew, shared-dep config |
| Web Components wrapper | framework agnostic | styling/event interop friction |

Hard problems to name: shared authentication/session, routing ownership, design
consistency, duplicated vendor bundles, cross-app state, error isolation,
observability across apps, and local development of one app against the shell.

For iframe messages, use an exact `targetOrigin` and verify sender origin,
source window and payload schema. Never treat a shell event or client permission
flag as authorization; enforce permissions on every backend operation.

## Practical follow-ups: editable financial data

**Q: Two users edit the same order — what happens?**
Keep a base version plus local draft. Send a version or `If-Match` ETag on save;
the server atomically checks it and rejects stale writes (often 409 or 412).
Preserve the draft, fetch current data and offer a clear compare/reapply flow;
do not silently last-write-win financial fields. Define how incoming updates
affect dirty cells, audit actor/change/version, and deduplicate retried commands
using server-enforced idempotency keys. Disable duplicate submit as UX only.

**Q: Why keep HTTP if updates use WebSocket?**
HTTP offers familiar request/response status, tracing and conditional writes;
WebSocket is useful for pushed deltas. Either can carry commands, but socket
commands need explicit correlation, acknowledgements, errors and idempotency.
Neither transport gives application-level exactly-once processing. On session
expiry or permission revocation, reauthorize/close streams and stop exposing
restricted data; distinguish unauthenticated 401 from forbidden 403 on HTTP.

---

## Scoring signals

Interviewers mark you up for: asking clarifying questions, stating assumptions,
drawing the component tree, naming where each piece of state lives, mentioning
loading/empty/error, accessibility, and explicitly comparing at least two
options. They mark you down for jumping straight to code and for one-word
answers about performance ("I'd use memo").
