# Stage 8 — High-level design (HLD) of large systems

**Goal:** in a 45–60 minute round, take a vague prompt ("design a chat app", "design a
news feed"), drive requirements, sketch a sensible architecture, define data and APIs,
and go deep on the parts that matter — with explicit trade-offs. Covers **frontend
system design** (most common for frontend roles) and the **backend HLD basics** you need
to hold a conversation about the whole system.

Prerequisites: stages 1–7. Core reading: [notes 16](../notes/16-spa-mpa-routing-and-rendering.md),
[notes 17](../notes/17-backend-communication.md), [notes 18](../notes/18-monolith-and-micro-frontends.md),
[notes 19](../notes/19-build-deploy-and-scale.md), [question-bank/07-system-design.md](../question-bank/07-system-design.md)
(framework, building blocks, News Feed worked example, prompt bank).

## 1. What this round tests

| Signal | Strong | Weak |
|---|---|---|
| Requirements | Asks about users, scale, devices, real-time, SEO, offline; writes them down | Starts drawing boxes immediately |
| Scoping | States MVP and what's out of scope | Tries to design everything |
| Architecture | Clear boxes and data flow; justified rendering and transport choices | Buzzword soup |
| Data and API | Concrete entities, endpoints, pagination, event shapes | "There's an API" |
| Depth | Picks 2–3 hard parts and goes deep (real-time ordering, caching, performance) | Stays shallow everywhere |
| Trade-offs | Names alternatives and why they were rejected | One option presented as the only one |
| Non-functional | Performance, a11y, security, i18n, observability, failure modes | Ignored |

## 2. Learning ladder

| Level | Topic | Do |
|---|---|---|
| 0 | Vocabulary: client, server, CDN, cache, API, database, queue, load balancer | §5 table — explain each in one sentence |
| 1 | The framework (RADIO) and time management | §3 — practise on one easy prompt |
| 2 | Frontend building blocks: rendering, data fetching/caching, real-time, pagination, offline, performance | §6 + [question-bank/07 building blocks](../question-bank/07-system-design.md#reusable-building-blocks-mention-these-by-name) |
| 3 | Backend building blocks: scaling, caching layers, databases, queues, consistency | §5 |
| 4 | Estimation (back of the envelope) | §4 |
| 5 | Worked examples | News Feed ([question-bank/07](../question-bank/07-system-design.md#worked-example-news-feed)), Chat (§7), E-commerce (§8), Collaborative editor (§9) |
| 6 | Senior depth: multi-team architecture, MFEs, design systems, platform concerns | [notes 18](../notes/18-monolith-and-micro-frontends.md), [stage 9](stage-9-senior-decisions-and-deployment.md) |

## 3. The framework — RADIO

| Step | Time (of ~50 min) | Output |
|---|---|---|
| **R**equirements | 5–8 | Functional list, non-functional list (scale, latency, devices, SEO, offline, a11y, i18n), out of scope |
| **A**rchitecture | 8–10 | Box diagram: client modules, BFF/API, services, CDN, real-time channel, storage |
| **D**ata model | 5–8 | Entities and fields; client store shape (normalized); what's cached where |
| **I**nterface (API) | 5–8 | REST/GraphQL endpoints, pagination, real-time event shapes, error format |
| **O**ptimizations / deep dives | 15–20 | Performance, real-time correctness, offline, a11y, security, observability, failure handling |
| Wrap-up | 2–3 | Summarize, trade-offs, what you'd do next |

The 8-phase version in [question-bank/07](../question-bank/07-system-design.md#the-framework-use-this-every-time--45-min)
is the same idea in finer steps.

### Requirement questions to always ask

| Area | Questions |
|---|---|
| Users and scale | How many daily users? Peak concurrency? Data size per user? Read- or write-heavy? |
| Platforms | Desktop web, mobile web, native apps sharing APIs? Low-end devices? Slow networks? |
| Freshness | Real-time, near-real-time (seconds), or on refresh? |
| SEO / sharing | Public pages that must be indexed or previewed in social apps? |
| Offline | Must anything work without network? |
| Auth and privacy | Logged-in only? Roles? Sensitive data? |
| Global | Languages, RTL, time zones, regions? |
| Quality bars | Accessibility standard (WCAG 2.2 AA), performance targets (Core Web Vitals) |
| Constraints | Existing design system, backend contracts, team size, deadline |

## 4. Back-of-the-envelope estimation

Use round numbers; show the method, not precision.

| Fact | Approximation |
|---|---|
| Seconds per day | 86,400 ≈ **10⁵** |
| 1 million requests/day | ≈ 12 per second average |
| Peak vs average | ×2 to ×10 (say ×5) |
| 1 KB × 1 billion | 1 TB |
| Memory read | ~100 ns |
| SSD random read | ~0.1 ms |
| Round trip in a data center | ~0.5 ms |
| Round trip across continents | ~150 ms |
| A WebSocket server node | tens of thousands of idle connections (depends heavily on stack) |

Example: 10 M daily users × 40 messages/day = 400 M messages/day ≈ 4,600/s average,
≈ 23,000/s peak. At ~200 bytes each → ~80 GB/day of message text (before replication
and indexes). If 30 % are online at peak → 3 M concurrent connections → on the order of
a hundred gateway nodes at ~30 k connections each.

What estimates drive: whether to paginate, how to fan out, caching needs, how many
connections, whether to virtualize, storage choice.

## 5. Backend building blocks a frontend engineer should know

```mermaid
flowchart LR
  U[Users] --> DNS[DNS] --> CDN[CDN / edge<br/>static assets, cached pages]
  CDN --> LB[Load balancer]
  LB --> GW[API gateway / BFF<br/>auth, rate limiting, aggregation]
  GW --> S1[Service A]
  GW --> S2[Service B]
  S1 --> C[(Cache<br/>Redis)]
  S1 --> DB[(Primary DB)]
  DB --> RR[(Read replicas)]
  S2 --> Q[[Queue / stream<br/>Kafka, SQS]]
  Q --> W[Workers<br/>emails, thumbnails, fan-out]
  W --> OS[(Object storage<br/>images, files)]
  OS --> CDN
  S2 --> SE[(Search index)]
```

| Block | One-sentence purpose | Trade-off to mention |
|---|---|---|
| CDN | Serve static assets and cacheable pages near users | Invalidation; personalized content can't be cached naively |
| Load balancer | Spread traffic across stateless instances | Sticky sessions needed only for stateful connections |
| Stateless services + horizontal scaling | Add instances to handle load | State must live in DB/cache |
| API gateway / BFF | Single entry: auth, rate limits, aggregation per client | Another hop; ownership |
| Cache (Redis) | Fast reads of hot data | Staleness, invalidation, cache stampede |
| SQL database | Relations, transactions, strong consistency | Harder to scale writes horizontally |
| NoSQL (key-value, wide-column, document) | Massive scale, flexible schema, partitioned by key | Limited joins/transactions; model by access pattern |
| Replication | Read replicas for scale and failover | Replication lag → read-your-writes issues |
| Sharding / partitioning | Split data by key across nodes | Hot partitions, cross-shard queries |
| Queue / stream | Decouple producers and consumers; absorb spikes; async work | Eventual consistency, ordering, retries, idempotency |
| Pub/sub | Broadcast events to many subscribers (real-time fan-out) | Delivery guarantees |
| Object storage | Files/images/video, served via CDN | Upload via pre-signed URLs |
| Search index | Full-text and faceted search | Indexing lag |
| Rate limiting | Protect services from abuse/overload | Fairness per user/IP |
| Observability | Logs, metrics, traces, alerts | Cost, sampling |

Concepts to name: **idempotency** (safe retries), **eventual vs strong consistency**,
**CAP** (under a network partition choose consistency or availability), **backpressure**,
**circuit breakers**, **graceful degradation**.

## 6. Frontend building blocks checklist

Go through this list in the deep-dive section; pick what matters for the prompt.

| Area | Decisions |
|---|---|
| Rendering | CSR / SSR / SSG / ISR / RSC / islands per route ([notes 16 §6](../notes/16-spa-mpa-routing-and-rendering.md#6-rendering-strategies)) |
| App architecture | Routes, feature modules, shell; MFEs only if multiple teams ([notes 18](../notes/18-monolith-and-micro-frontends.md)) |
| State | Server cache vs client store vs URL; normalized entities ([notes 15 §6](../notes/15-architecture-patterns-and-state.md#6-state-categories-and-where-each-belongs)) |
| Data fetching | REST vs GraphQL, BFF, pagination (cursor), prefetching, dedupe, cache invalidation |
| Real-time | Polling vs SSE vs WebSocket; snapshot + delta; ordering, dedupe, gap detection, resync ([notes 17 §9](../notes/17-backend-communication.md#9-choosing-the-transport)) |
| Performance | Code splitting, virtualization, image strategy, caching headers, Core Web Vitals budgets |
| Offline | Service worker caching, IndexedDB outbox, conflict resolution |
| Accessibility | Semantics, keyboard, focus management, live regions |
| Security | XSS (sanitization, CSP), CSRF, auth token storage, permissions enforced server-side |
| i18n | Message catalogs, `Intl`, RTL, locale routing |
| Observability | RUM (web vitals), error tracking, logs with correlation IDs, feature flags |
| Failure modes | Retries with backoff, timeouts, partial failures, error boundaries, degraded UI |

## 7. Worked example — chat application (web client of a WhatsApp/Slack-like product)

### R — Requirements

- **Functional:** 1:1 and group conversations; send/receive text in real time; history
  with infinite scroll; unread counts; typing indicators; read receipts; online presence;
  image attachments; notifications. Search is stretch.
- **Non-functional:** 10 M DAU; message delivery p95 under ~300 ms when online;
  mobile and desktop web; works on flaky networks (queue while offline); WCAG 2.2 AA;
  no message loss or duplicates in the UI.
- **Out of scope:** voice/video calls, end-to-end encryption details, bots.

### Estimation

From §4: ~23 k messages/s at peak, ~3 M concurrent connections, ~80 GB/day text.
→ Persistent connections and horizontal gateway scaling; partitioned message storage;
history must be paginated; the client must virtualize long conversations.

### A — Architecture

```mermaid
flowchart LR
  subgraph Client[Web client]
    UI[UI: conversation list, message list, composer]
    ST[Normalized store + query cache]
    RT[Realtime client<br/>WebSocket, reconnect, outbox]
    SW[Service worker<br/>push, asset cache]
    IDB[(IndexedDB<br/>recent messages, outbox)]
  end
  UI --> ST
  ST <--> RT
  RT <--> IDB
  RT <-->|WebSocket| GW[WebSocket gateways]
  UI -->|REST: history, conversations, uploads| API[API / BFF]
  GW --> CH[Chat service]
  API --> CH
  CH --> MS[(Message store<br/>partitioned by conversationId)]
  CH --> PS[[Pub/sub<br/>fan-out to gateways]]
  PS --> GW
  CH --> PN[Push notification service]
  PN --> SW
  API --> OS[(Object storage via pre-signed URL)] --> CDN[CDN for media]
  GW --> PR[Presence service<br/>heartbeats, TTL]
```

- **Transport:** WebSocket for two-way, low-latency events (send, receive, typing,
  receipts). REST for history, conversation list and uploads (cacheable, paginated).
- **Gateways** hold connections; **pub/sub** delivers a message to whichever gateway each
  recipient is connected to.
- **Media:** client asks the API for a pre-signed URL, uploads directly to object
  storage, sends a message referencing the file; recipients load it via CDN.
- **Notifications:** Web Push through the service worker when the tab is closed.

### D — Data model

```ts
type Conversation = {
  id: string;
  type: 'direct' | 'group';
  title?: string;
  memberIds: string[];
  lastMessage?: { id: string; preview: string; createdAt: string };
  unreadCount: number;
  lastReadMessageId?: string;
};

type Message = {
  id: string;              // server ID, time-sortable (e.g. ULID)
  clientId: string;        // generated by the sender; idempotency + matching the optimistic copy
  conversationId: string;
  senderId: string;
  seq: number;             // per-conversation sequence number for ordering and gap detection
  body: string;
  attachments?: { url: string; mime: string; width?: number; height?: number }[];
  createdAt: string;
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed'; // client-side for own messages
};

// Client store (normalized)
type ChatState = {
  conversations: { byId: Record<string, Conversation>; order: string[] };
  messages: Record<string, { byId: Record<string, Message>; order: string[]; hasMoreBefore: boolean; lastSeq: number }>;
  outbox: Message[];       // persisted to IndexedDB until acknowledged
};
```

Storage: messages partitioned by `conversationId`, clustered by `seq`/time — a
wide-column store (Cassandra-style) suits this append-heavy, read-by-conversation pattern.

### I — Interface

```
GET  /conversations?cursor=…&limit=30                → { items: Conversation[], nextCursor }
GET  /conversations/:id/messages?before=<seq>&limit=50 → { items: Message[], hasMore }
POST /uploads                                          → { uploadUrl, fileUrl }   (pre-signed)
POST /conversations/:id/read   { messageId }
```

WebSocket events (JSON, versioned):

```jsonc
// client → server
{ "type": "message.send", "clientId": "c-7f3", "conversationId": "cv1", "body": "Hi" }
{ "type": "typing", "conversationId": "cv1" }
{ "type": "sync", "cursors": { "cv1": 1042, "cv2": 88 } }          // after reconnect

// server → client
{ "type": "message.ack", "clientId": "c-7f3", "id": "m-91", "seq": 1043, "createdAt": "…" }
{ "type": "message.new", "message": { /* Message */ } }
{ "type": "receipt", "conversationId": "cv1", "userId": "u2", "lastReadSeq": 1043 }
{ "type": "presence", "userId": "u2", "online": true }
```

### O — Deep dives

**1. Sending reliably (optimistic UI, idempotency)**

```mermaid
sequenceDiagram
  participant UI
  participant Outbox as Outbox (IndexedDB)
  participant WS as WebSocket
  participant S as Chat service
  UI->>Outbox: add {clientId, status: sending}
  UI->>UI: render immediately (optimistic)
  Outbox->>WS: message.send (when connected)
  WS->>S: persist (dedupe by clientId)
  S-->>WS: message.ack {clientId, id, seq}
  WS-->>UI: replace optimistic copy, status: sent
  Note over Outbox,S: no ack before timeout → resend same clientId (safe: server dedupes)
```

- Show `sending` → `sent` → `delivered` → `read`; `failed` with a Retry button.
- The server deduplicates by `clientId`, so retries never create duplicates.

**2. Ordering, duplicates and gaps**

- Sort by server `seq`; place optimistic messages at the end until acknowledged.
- Ignore events whose `id` is already in the store (dedupe).
- If a `message.new` arrives with `seq > lastSeq + 1`, there's a **gap** → fetch the
  missing range via REST.
- After reconnect, send `sync` with the last known `seq` per open conversation; the server
  replays missed events (or the client refetches).

**3. Rendering long conversations**

- Virtualized list with variable heights, anchored to the bottom
  ([stage 6 §5–§6](stage-6-optimized-components.md#5-infinite-scroll)).
- Reverse infinite scroll for history keeping the scroll position.
- If the user has scrolled up, don't auto-jump on new messages — show a "N new
  messages" pill.
- Lazy-load images with fixed aspect ratio to prevent layout shift.

**4. Connection lifecycle**

- Reconnect with exponential backoff + jitter; heartbeats; `online`/`offline` events
  ([notes 17 §8](../notes/17-backend-communication.md#8-websocket)).
- Multiple tabs: elect one leader tab (Web Locks API or `BroadcastChannel`) to hold the
  socket and broadcast events to others — or accept one socket per tab at this scale.
- Pause typing/presence events when the tab is hidden.

**5. Accessibility**

- Message list as a `log` region (`role="log"`, polite) so new messages are announced
  without stealing focus; don't announce your own sends twice.
- Keyboard: composer always reachable, Up arrow to edit last message, focus management
  when switching conversations.

**6. Security**

- Render message text as text (React escaping); sanitize any rich formatting; generate
  link previews server-side (avoids leaking the user's IP and SSRF on the client).
- Authorization on every server event (membership checks), not just in the UI.
- Auth for WebSocket via cookie or short-lived ticket ([notes 17 §8](../notes/17-backend-communication.md#8-websocket)).

**7. Observability**

- Client metrics: send-to-ack latency, reconnect counts, failed sends, gap refetches,
  long tasks while scrolling; error tracking with release tags.

### Trade-offs to state

| Decision | Chosen | Alternative | Why |
|---|---|---|---|
| Transport | WebSocket + REST | SSE + POST | Two-way, frequent small events; SSE would need a POST per send |
| Group fan-out | Fan-out on write via pub/sub | Fan-out on read | Low latency for typical group sizes; switch to read-time for huge channels |
| Storage | Wide-column partitioned by conversation | Relational | Append-heavy, read by conversation, massive scale |
| Offline | IndexedDB outbox + recent cache | Online-only | Flaky mobile networks are a stated requirement |

## 8. Worked example (short) — e-commerce product listing and product pages

- **Requirements:** SEO critical, fast LCP on mobile, faceted filters, personalized
  recommendations, cart, A/B tests, multiple locales.
- **Rendering:** listing and product pages SSR/ISR at the edge with CDN caching
  (`s-maxage`, `stale-while-revalidate`); personalized widgets loaded client-side or via
  streaming so the main HTML stays cacheable; cart as a client island.
- **Data:** search service (inverted index) for facets; filters **in the URL**
  (`/shoes?size=9&color=black&sort=price`) for shareability and SEO; cursor pagination
  with crawlable page links.
- **Performance:** image CDN with `srcset`, AVIF/WebP, fixed aspect ratios; preload the
  hero image; JS budget per route; prefetch the product page on hover.
- **Cart:** optimistic add with rollback; server is source of truth for price and stock;
  cart count in a small client store synced across tabs (`BroadcastChannel`).
- **Experiments:** feature flags evaluated at the edge to avoid layout flicker.
- **Observability:** RUM per template (listing/product/checkout), conversion funnel events.

## 9. Worked example (key points) — collaborative document editor

- **Core problem:** concurrent edits must converge. Options: **OT** (operational
  transformation, central server transforms operations) or **CRDTs** (Yjs/Automerge —
  merge without central coordination, work offline).
- **Transport:** WebSocket for operations and presence (cursors/selections).
- **Data:** document as a sequence of operations + periodic snapshots; version vectors.
- **Client:** local-first edits applied immediately; operations batched per frame;
  awareness (other cursors) throttled; offline edits stored in IndexedDB and merged on reconnect.
- **Scale:** one "room" per document routed to the same server (or a CRDT relay); snapshot
  compaction to keep load times low.
- **Permissions:** viewer/commenter/editor enforced server-side; comments as anchored ranges.

## 10. Prompt bank — with the deep dive each one is really about

| Prompt | The interesting part |
|---|---|
| News feed | Pagination stability, ranking, real-time "new posts" pill, virtualization ([worked example](../question-bank/07-system-design.md#worked-example-news-feed)) |
| Autocomplete / typeahead | Debounce, abort, caching by prefix, trie/ranking on server, keyboard a11y |
| Chat | Ordering, idempotency, offline outbox, reconnection (§7) |
| Collaborative editor (Docs) | OT vs CRDT, presence, offline merge (§9) |
| Spreadsheet (Sheets) | 2D virtualization, formula dependency graph (topological recalculation), collaboration |
| Whiteboard / Figma-like canvas | Canvas/WebGL rendering, hit testing, scene graph, multiplayer cursors |
| Video player (YouTube) | Adaptive bitrate (HLS/DASH), buffering, preloading, captions, analytics beacons |
| Streaming home page (Netflix) | Rows of carousels, image-heavy performance, personalization, TV/remote navigation |
| Kanban (Jira/Trello) | DnD with keyboard, fractional ordering, optimistic moves, real-time sync |
| Image grid (Pinterest) | Masonry layout, virtualization, image loading strategy |
| Notification system | Delivery channels, read state sync across tabs/devices, batching |
| Checkout / payments | Idempotency keys, 3-D Secure redirects, PCI scope via hosted fields/iframes, error recovery |
| Analytics dashboard | Large datasets, charts in canvas, Web Workers, caching, export |
| Live sports scores / trading ticker | SSE vs WebSocket, coalescing updates, snapshot + delta |
| Ride tracking map (Uber) | Map tiles, location streaming, interpolation/animation, battery |
| Embeddable widget / SDK | Isolation (iframe vs Shadow DOM), versioning, size budget, CSP friendliness |
| Design system / component library | Tokens, theming, headless + styled layers, versioning, a11y testing |
| Micro-frontend platform | Composition, contracts, independent deploys ([notes 18](../notes/18-monolith-and-micro-frontends.md)) |
| Photo upload service | Chunked/resumable uploads, concurrency pool, progress, retries |

## 11. Scoring yourself

| Area | 0 | 1 | 2 |
|---|---|---|---|
| Requirements | None asked | Some | Functional + non-functional + scope agreed |
| Architecture | Unclear | Boxes without flow | Clear data flow with justified choices |
| Data + API | Missing | Vague | Concrete entities, endpoints, events, pagination |
| Deep dives | None | Shallow on many | Deep on 2–3 critical areas |
| Trade-offs | None | Mentioned | Alternatives compared with reasons |
| Non-functional | Ignored | Listed | Designed in (perf, a11y, security, observability, failures) |
| Communication | Monologue / lost | OK | Drives the session, checks in, manages time |

Pass: 11+/14 on two different prompts.

## 12. Common mistakes that lose points

- Designing before agreeing requirements and scale.
- Only backend boxes in a *frontend* design round (or only components in a full-stack round).
- No API or data model — everything stays abstract.
- Choosing WebSockets/GraphQL/micro-frontends by default without a reason.
- Ignoring failure modes: reconnects, partial failures, retries, offline.
- Spending 30 minutes on one box and never reaching the deep dives.
- Forgetting accessibility, security and observability.

## 13. Exit gate — move to stage 9 when all are true

- [ ] I can explain every block in §5 in one sentence with one trade-off.
- [ ] I can do a back-of-the-envelope estimate for a new prompt.
- [ ] I have presented News Feed and Chat end to end from memory with diagrams.
- [ ] Four more prompts from §10 done, each scoring 11+/14 (self or peer).
- [ ] For each, I wrote down the alternative I rejected and why.

Previous: [Stage 7](stage-7-state-and-frameworks.md) · Next: [Stage 9 — Senior decisions and deployment](stage-9-senior-decisions-and-deployment.md)
