# 18 — Monolith, modular monolith and micro-frontends

## 1. The spectrum

```mermaid
flowchart LR
  M[Monolith SPA<br/>one repo, one build, one deploy] --> MM[Modular monolith<br/>one deploy, enforced module boundaries]
  MM --> MF[Micro-frontends<br/>independently built and deployed apps<br/>composed into one UX]
```

| | Monolith | Modular monolith | Micro-frontends |
|---|---|---|---|
| Codebase | One app | One app, strict feature packages | Several apps (repos or monorepo packages) |
| Build / deploy | Single | Single | **Independent per team** |
| Team autonomy | Low as teams grow | Medium | High |
| Consistency | Easy | Easy | Needs a design system + governance |
| Performance | Best (one bundle graph, deduped deps) | Best | Risk of duplicate deps, extra requests |
| Operational complexity | Low | Low | **High** (versioning, runtime integration, observability) |
| Good for | Small–medium teams | Most growing products | Many teams, separate release cadences, legacy migration |

**Micro-frontends solve an organizational problem** (many teams blocking each other
on one release train), not a technical one. If you have one or two teams, a modular
monolith in a monorepo is usually better.

## 2. When micro-frontends make sense

- 4+ teams owning distinct business domains (catalog, checkout, account, support).
- Teams need to release independently, on different schedules.
- Migrating a legacy app gradually (**strangler fig**: new MFEs replace old sections
  one route at a time).
- Different parts genuinely need different tech or lifecycles (rare — avoid "framework
  zoo").

## 3. How to split

| Split | Description | Example |
|---|---|---|
| **Vertical (by route/domain)** — preferred | Each MFE owns whole pages for a domain | `/catalog/*` → Catalog team, `/checkout/*` → Checkout team |
| Horizontal (by fragment) | Several MFEs on one page | Header, recommendations widget, cart drawer on the product page |

Vertical splits keep communication minimal. Horizontal splits multiply runtime
coordination — use sparingly (shared header, cart widget).

## 4. Composition approaches

| Approach | When composed | How | Pros | Cons |
|---|---|---|---|---|
| npm packages | **Build time** | Shell installs `@org/catalog` | Simple, type-safe, one optimized bundle | Not independent deploys — shell must rebuild to update |
| Server-side | Request time on server/edge | SSI/ESI includes, Next.js Multi-Zones, fragment services | Fast first paint, SEO | Server infrastructure; client interactivity still needs care |
| Iframes | Runtime | Each MFE in an `<iframe>` | Strongest isolation (CSS, JS, security) | Heavy, awkward routing/sizing/focus/a11y, `postMessage` only |
| Web Components | Runtime | MFE registers `<catalog-app>` | Framework-agnostic, style isolation via Shadow DOM | SSR limited; React–custom element props/events glue |
| **Module Federation** | **Runtime** | Host loads remote modules from `remoteEntry.js`/manifest, sharing deps | Real independent deploys, shared React singleton, lazy loading | Bundler coupling, version negotiation complexity |
| Native ESM + import maps / single-spa | Runtime | Load ES modules by URL; lifecycle `mount`/`unmount` | Bundler-agnostic | You manage sharing and lifecycles |

## 5. Assembling micro-frontends: the shell (host)

```mermaid
flowchart TB
  subgraph Shell[App shell / host]
    L[Layout: header, nav, footer]
    RT[Top-level router]
    AU[Auth session, feature flags]
    DS[Design system + tokens]
    EB[Event bus / contracts]
    ER[Error boundaries + monitoring]
  end
  RT -- /catalog/* --> C[Catalog MFE]
  RT -- /checkout/* --> K[Checkout MFE]
  RT -- /account/* --> A[Account MFE]
  L -- fragment --> CW[Cart widget MFE]
  MAN[(MFE manifest<br/>name → URL/version)] --> Shell
```

Shell responsibilities:

1. **Load** MFEs (lazily, per route) using a manifest of URLs/versions.
2. **Top-level routing**: shell owns `/catalog/*`; the Catalog MFE owns everything
   below with a `basename`.
3. **Cross-cutting services**: auth/session, feature flags, analytics, i18n, theme —
   passed to MFEs through a small, versioned contract.
4. **Isolation and resilience**: each MFE inside an error boundary with a fallback; a
   remote that fails to load must not blank the page.
5. **Consistency**: design system and tokens.

### A framework-agnostic contract

```ts
// shared-contracts package (versioned, owned jointly)
export interface MicroFrontendProps {
  basename: string;                       // e.g. "/catalog"
  user: { id: string; name: string } | null;
  navigate: (to: string) => void;         // cross-MFE navigation goes through the shell
  bus: EventBus;                          // typed events (see page 15)
}

export interface MicroFrontend {
  mount(container: HTMLElement, props: MicroFrontendProps): void;
  update?(props: MicroFrontendProps): void;
  unmount(container: HTMLElement): void;
}
```

```jsx
// Catalog MFE entry — implemented with React, but the shell doesn't need to know
import { createRoot } from 'react-dom/client';

const roots = new WeakMap();

export function mount(container, props) {
  const root = createRoot(container);
  root.render(<CatalogApp {...props} />);
  roots.set(container, root);
}

export function unmount(container) {
  roots.get(container)?.unmount();
  roots.delete(container);
}
```

```js
// Shell: load by URL from a manifest that each team's pipeline updates
const manifest = await fetch('/mfe-manifest.json', { cache: 'no-cache' }).then(r => r.json());
// { "catalog": "https://cdn.example.com/catalog/1.14.2/entry.js", ... }

const catalog = await import(/* @vite-ignore */ manifest.catalog);
catalog.mount(document.querySelector('#outlet'), {
  basename: '/catalog',
  user,
  navigate: to => router.navigate(to),
  bus,
});
// on route leave: catalog.unmount(container)
```

### Module Federation (webpack 5 / Rspack; Vite via plugin)

```js
// catalog (remote) — webpack.config.js
const { ModuleFederationPlugin } = require('webpack').container;

new ModuleFederationPlugin({
  name: 'catalog',
  filename: 'remoteEntry.js',
  exposes: { './CatalogApp': './src/CatalogApp' },
  shared: {
    react: { singleton: true, requiredVersion: '^19.0.0' },
    'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  },
});
```

```js
// shell (host) — webpack.config.js
new ModuleFederationPlugin({
  name: 'shell',
  remotes: { catalog: 'catalog@https://cdn.example.com/catalog/remoteEntry.js' },
  shared: {
    react: { singleton: true, requiredVersion: '^19.0.0' },
    'react-dom': { singleton: true, requiredVersion: '^19.0.0' },
  },
});
```

```jsx
// shell usage — remote loads on first visit to the route
const CatalogApp = lazy(() => import('catalog/CatalogApp'));

<Route path="/catalog/*" element={
  <ErrorBoundary fallback={<SectionUnavailable name="Catalog" />}>
    <Suspense fallback={<PageSkeleton />}>
      <CatalogApp basename="/catalog" user={user} />
    </Suspense>
  </ErrorBoundary>
} />
```

Key concepts:

- **Remote** exposes modules; **host** consumes them; an app can be both.
- `remoteEntry.js` (or an `mf-manifest.json` in Module Federation 2.0) tells the host
  which chunks exist and which shared deps the remote can use.
- **Shared singletons**: React must be one instance — two copies break hooks and
  context. Version ranges are negotiated at runtime.
- Use an async boundary in the host entry (`index.js` → `import('./bootstrap')`) so
  shared modules can be negotiated before the app starts.
- **Dynamic remotes**: in production, resolve remote URLs at runtime from a manifest
  (per environment) instead of hard-coding them at build time.

## 6. Communication between micro-frontends

Keep it **small, explicit and versioned**. The less MFEs know about each other, the
more independently they deploy.

| Mechanism | Use for | Notes |
|---|---|---|
| Props/contract from shell | User, config, `navigate`, feature flags | Most explicit; typed in a shared contracts package |
| **Custom DOM events / event bus** | "Something happened" (`cart:item-added`) | Decoupled; define event names + payload types centrally |
| URL | Shareable state (selected product, filters) | Free deep-linking |
| Shared tiny store (from shell) | Truly global state: session, cart count | Keep minimal; avoid one giant shared Redux store (tight coupling) |
| `BroadcastChannel` | Cross-tab sync (logout everywhere) | |
| `postMessage` | Iframe-based MFEs | Validate `origin` |
| Backend | Source of truth for business data | MFEs re-fetch rather than pass large data around |

```js
// Checkout MFE announces
window.dispatchEvent(new CustomEvent('cart:item-added', {
  detail: { version: 1, productId: 'p1', qty: 1 },   // version the payload
}));

// Header MFE listens
window.addEventListener('cart:item-added', e => incrementBadge(e.detail.qty));
```

Anti-patterns: importing another MFE's internals, sharing mutable global objects,
synchronous "ask another MFE for data" calls, chains of events triggering events.

## 7. Styling and UI consistency

- Shared **design system** package (components + tokens as CSS variables) — versioned,
  ideally loaded once and shared.
- Scope styles: CSS Modules, CSS-in-JS with prefixes, or Shadow DOM for hard isolation.
- No global resets or bare element selectors from MFEs; only the shell sets globals.
- Lint and visual regression tests to catch drift.

## 8. Build and deploy pipeline

```mermaid
flowchart LR
  subgraph Team[Each MFE team, independently]
    PR[PR] --> CI[CI: lint, typecheck, unit tests, contract tests]
    CI --> B[Build: hashed chunks + entry]
    B --> CDN[Upload to CDN<br/>/catalog/1.14.2/ immutable]
    CDN --> STG[Update STAGING manifest → E2E smoke tests]
    STG --> PROD[Update PROD manifest<br/>catalog → 1.14.2]
  end
  PROD --> SHELL[Shell reads manifest at runtime<br/>users get new version on next load]
  PROD -. rollback = repoint manifest to 1.14.1 .-> SHELL
```

- **Versioned, immutable paths** on the CDN (`/catalog/1.14.2/…`) with
  `Cache-Control: max-age=31536000, immutable`.
- **Manifest / entry files** are small and `no-cache` so changes propagate immediately.
- **Rollback** = repoint the manifest to the previous version (seconds, no rebuild).
- Canary: serve the new version's manifest to a percentage of users or internal staff.
- Keep previous versions' chunks available — users with an open tab still request them.
- **Monorepo or polyrepo**: both work. A monorepo (Nx, Turborepo) makes shared
  contracts/design system changes atomic while still deploying apps separately.

## 9. Testing micro-frontends

| Level | What |
|---|---|
| Unit/component | Inside each MFE, as usual |
| **Contract tests** | Shell ↔ MFE props and event payload schemas; fail CI if a breaking change ships |
| Integration | Each MFE mounted in a minimal shell harness |
| E2E | Critical journeys across MFEs (browse → add to cart → checkout) in staging |
| Monitoring | Error rates and load failures per MFE/version in production |

## 10. Pitfalls and how to avoid them

| Pitfall | Mitigation |
|---|---|
| Duplicate React/libraries → large bundles | Shared singletons, aligned major versions, bundle budgets per MFE |
| Two React copies → "invalid hook call" | `singleton: true`, consistent `requiredVersion` |
| Remote down → blank page | Error boundary + fallback, timeouts, retry, health checks |
| Inconsistent UX | Design system, UX governance, shared lint rules |
| Breaking contract changes | Versioned contracts, contract tests, deprecation windows |
| Too many tiny MFEs | Split by business domain, not by component |
| Routing conflicts (two routers fighting) | Shell owns top-level routing; MFEs use `basename`; cross-MFE navigation via shell |
| Global CSS leaks | Scoping, no global selectors in MFEs |
| Hard debugging | Per-MFE source maps, version tags in error reports, distributed tracing IDs |

## 11. Interview answer template — "How would you build and assemble micro-frontends?"

1. **Justify**: N teams, independent releases, distinct domains; otherwise a modular monolith.
2. **Split vertically** by domain/route; a few horizontal fragments (header, cart widget).
3. **Shell**: layout, top-level routing, auth, flags, design system, error boundaries.
4. **Composition**: Module Federation (or ESM + manifest) with React as a shared
   singleton; lazy-load per route; dynamic remote URLs from a manifest.
5. **Contracts**: typed props + versioned events; URL for shareable state; minimal
   shared state.
6. **Deploy**: independent pipelines, immutable versioned CDN paths, `no-cache`
   manifest, canary and instant rollback.
7. **Quality**: contract tests, E2E on key journeys, per-MFE monitoring and budgets.
8. **Trade-offs**: duplication, consistency, operational overhead — and how you contain them.

## 12. Interview checks

1. Monolith vs modular monolith vs micro-frontends — when each?
2. Vertical vs horizontal split?
3. Compare build-time, server-side, iframe, Web Component and Module Federation composition.
4. What does the shell own? What does an MFE own?
5. How does Module Federation share React? What happens with two React copies?
6. How do MFEs communicate? What should they never do?
7. How do you deploy and roll back one MFE without redeploying the others?
8. How do you keep UX consistent across teams?
9. How do you handle a remote that fails to load?
10. How do you test contracts between MFEs?

Previous: [17 — Talking to the backend](17-backend-communication.md) · Next: [19 — Build, deploy and scale](19-build-deploy-and-scale.md)
