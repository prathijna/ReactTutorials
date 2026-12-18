# 19 — Build, deploy and scale a frontend

## 1. What a production build does

```mermaid
flowchart LR
  SRC[Source<br/>TS, JSX, CSS, images] --> TR[Transpile<br/>TS/JSX → JS for target browsers]
  TR --> G[Module graph<br/>resolve imports]
  G --> TS[Tree shaking<br/>drop unused exports]
  TS --> CS[Code splitting<br/>route and dynamic import chunks]
  CS --> MIN[Minify + compress-friendly output]
  MIN --> H[Content-hashed filenames<br/>app.3f9a1c.js]
  H --> OUT[dist/ + source maps + manifest]
```

| Step | Why |
|---|---|
| Transpile | Browsers don't run TS/JSX; downlevel syntax for your browser targets (`browserslist`) |
| Bundle | Fewer, optimized requests; resolve `node_modules` |
| Tree shaking | Remove unused code — needs ES modules and side-effect-free packages (`"sideEffects": false`) |
| Code splitting | Load per route/feature on demand |
| Minify | Smaller transfer; brotli/gzip applied by server/CDN |
| Hash filenames | Long-term caching + cache busting on change |
| Source maps | Debug minified code (upload to error tracker; don't necessarily serve publicly) |

### Tools

| Tool | Role |
|---|---|
| **Vite** | Dev server serving native ESM with fast HMR; production builds via Rollup (moving to the Rust-based Rolldown) |
| webpack | Mature, highly configurable bundler; origin of Module Federation |
| Rspack | Rust webpack-compatible bundler (much faster builds) |
| esbuild / SWC | Very fast transpilers/minifiers used inside other tools |
| Turbopack | Next.js bundler |
| Babel | Plugin-based transpiler; still used for custom transforms |

Dev build: unminified, fast rebuilds, HMR, extra warnings (React dev checks, StrictMode
double-invocation). Prod build: optimized, minified, dev checks stripped. Never ship a
dev build.

### Environment configuration

```js
const apiUrl = import.meta.env.VITE_API_URL;   // replaced at BUILD time, visible to everyone
```

- Everything in a frontend bundle is **public** — never put secrets in env vars that
  end up in client code.
- **Build once, deploy many**: to promote the same artifact through dev → staging →
  prod, load environment config at runtime (e.g., `/config.json` served per environment)
  instead of rebuilding per environment.

## 2. CI/CD pipeline

```mermaid
flowchart LR
  PR[Pull request] --> I[Install<br/>npm ci, lockfile]
  I --> Q[Lint + typecheck + unit tests]
  Q --> B[Build + bundle size check]
  B --> PV[Preview deploy per PR]
  PV --> E[E2E smoke on preview]
  E --> M[Merge to main]
  M --> S[Deploy staging + smoke]
  S --> C[Prod canary 5%]
  C --> MON{Error rate and vitals OK?}
  MON -- yes --> F[100% rollout]
  MON -- no --> RB[Automatic rollback]
```

Quality gates worth automating: ESLint, `tsc --noEmit`, unit/component tests with
coverage on changed code, bundle-size budget, accessibility checks (axe in tests),
dependency audit, secret scanning, Lighthouse CI on key pages.

## 3. Hosting and caching

| Option | Fits | Notes |
|---|---|---|
| Static hosting + CDN | SPAs, SSG sites | Object storage + CDN, or platforms like Netlify/Vercel/Cloudflare Pages/Azure Static Web Apps |
| Container (Nginx) | Enterprise/Kubernetes standardization | Same image across environments |
| Node server (SSR) | Next.js/Remix-style SSR | Scale horizontally; cache HTML at the CDN where possible |
| Serverless / edge functions | SSR, middleware, personalization near users | Cold starts, runtime limits |

### Multi-stage Docker image for an SPA

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
```

```nginx
server {
  listen 80;
  root /usr/share/nginx/html;

  # Hashed assets: cache "forever"
  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }

  # HTML: always revalidate so users pick up new deploys; SPA fallback for deep links
  location / {
    add_header Cache-Control "no-cache";
    try_files $uri /index.html;
  }
}
```

## 4. Release strategies

| Strategy | How | Benefit |
|---|---|---|
| Blue–green | Two environments; switch traffic at once | Instant switch and rollback |
| Canary | Small % of users get the new version first | Limits blast radius |
| Feature flags | Deploy code dark; enable per user/segment | Decouple deploy from release; kill switch |
| Preview environments | A URL per pull request | Review/QA before merge |
| Rollback | Re-point to previous immutable artifact | Minutes, not a rebuild |

### The "old tab after deploy" problem

A user's open tab has the old `index.html`, which references chunk files. If a deploy
deletes them, the next lazy route fails with a chunk load error.

Fixes:

1. Keep previous builds' assets on the CDN for a while (don't wipe `/assets` on deploy).
2. Catch chunk load failures and reload once:

```js
function lazyWithReload(factory) {
  return lazy(() =>
    factory()
      .then(module => {
        sessionStorage.removeItem('chunk-reload');
        return module;
      })
      .catch(error => {
        if (!sessionStorage.getItem('chunk-reload')) {
          sessionStorage.setItem('chunk-reload', '1');
          window.location.reload();
          return new Promise(() => {});           // keep Suspense waiting while reloading
        }
        throw error;                              // already retried → show error boundary
      }),
  );
}

// Vite also fires an event you can hook:
window.addEventListener('vite:preloadError', () => window.location.reload());
```

3. Poll a `/version.json` and show "A new version is available — Refresh".

## 5. Scaling: the dimensions to talk about

"How do you scale a frontend?" has several answers. Name the dimension first.

### a) Traffic (more users)

- Static assets on a **CDN** scale almost without limit; make HTML cacheable where
  possible (`s-maxage`, `stale-while-revalidate`) for SSR pages.
- SSR servers: stateless, horizontally scaled behind a load balancer; cache data
  fetches; consider edge rendering for latency.
- Protect the backend **from your own frontend**: dedupe requests, batch, cache with
  stale times, back off polling when hidden, retry with **jitter**, debounce search.

### b) Performance (Core Web Vitals, measured at the 75th percentile of real users)

| Metric | Good | Main levers |
|---|---|---|
| **LCP** (Largest Contentful Paint) | ≤ 2.5 s | Fast TTFB/CDN, preload hero image, `fetchpriority="high"`, SSR/SSG, compress images (AVIF/WebP), avoid render-blocking resources |
| **INP** (Interaction to Next Paint) | ≤ 200 ms | Less JS, break up long tasks, yield, `useTransition`, workers, virtualization, avoid huge re-renders |
| **CLS** (Cumulative Layout Shift) | ≤ 0.1 | Width/height or `aspect-ratio` on media, reserve space for ads/banners, `font-display` + font metric overrides |

Other levers: route-level code splitting, lazy-load below-the-fold, tree-shake large
libraries, `<link rel="preconnect">`, HTTP caching, service worker caching, image CDN,
performance budgets enforced in CI.

### c) Data volume

- Virtualize long lists/tables (render only visible rows).
- Server-side pagination/filtering/sorting; cursor-based infinite queries.
- Normalize cached entities; memoize expensive selectors.
- Move heavy computation (CSV parsing, diffing, image processing) to a Web Worker.
- Stream large responses instead of waiting for the full payload.

### d) Codebase and team size

- TypeScript `strict`, shared ESLint config, Prettier, consistent patterns.
- Feature-based folders with enforced boundaries; monorepo tooling (Nx/Turborepo)
  with cached builds and "affected" tests.
- Design system + Storybook; documented component APIs.
- `CODEOWNERS`, architecture decision records (ADRs), RFCs for big changes.
- Testing pyramid: many unit/component tests, fewer integration, few critical E2E.
- Automated dependency updates (Renovate/Dependabot) with CI as a safety net.
- When teams block each other: modular monolith → micro-frontends ([page 18](18-monolith-and-micro-frontends.md)).

### e) Reliability and observability

```js
// Real-user monitoring of Core Web Vitals
import { onLCP, onINP, onCLS } from 'web-vitals';

const report = metric =>
  navigator.sendBeacon('/rum', JSON.stringify({ name: metric.name, value: metric.value, id: metric.id, page: location.pathname }));

onLCP(report);
onINP(report);
onCLS(report);
```

- **Error tracking** (e.g. Sentry) with release/version tags and uploaded source maps.
- **RUM** for real performance; **synthetic** checks for key journeys.
- Structured client logs with correlation IDs that match backend traces.
- Dashboards + alerts on error rate, vitals and API failure rate per release.
- Error boundaries, graceful degradation, feature-flag kill switches.

### f) Global reach

- i18n (message catalogs, `Intl` formatting, pluralization), RTL layouts, time zones.
- Multi-region CDN; localized content caching.
- Accessibility (WCAG 2.2 AA) as a non-negotiable quality bar.

### g) Security at scale

- Content Security Policy, Trusted Types, Subresource Integrity for third-party scripts.
- Dependency and secret scanning in CI; lockfiles; review new dependencies.
- See [page 20](20-extras-and-rapid-fire.md).

## 6. Answer template — "Your app grows from 1k to 1M users. What changes?"

1. **Measure first**: RUM (vitals per route/device), error rates, API latency, bundle analysis.
2. **Delivery**: CDN for everything static, immutable hashed assets, HTML caching strategy, compression.
3. **Load less**: route splitting, lazy heavy widgets, image optimization, remove unused deps, budgets in CI.
4. **Do less on the main thread**: virtualization, memoization where measured, workers, transitions.
5. **Protect the backend**: caching/stale times, dedupe, batching, backoff with jitter, pagination.
6. **Reliability**: error boundaries, monitoring/alerting, canary releases, feature flags, fast rollback.
7. **Organization**: module boundaries, design system, ownership, then MFEs only if teams block each other.

## 7. Interview checks

1. What happens during a production build? What makes tree shaking work?
2. Why hash filenames? What cache headers go on `index.html` vs assets?
3. Why are frontend environment variables never secret? How do you build once and deploy to many environments?
4. Describe your ideal frontend CI/CD pipeline.
5. Blue–green vs canary vs feature flags?
6. How do you handle chunk load errors after a deploy?
7. What are LCP, INP and CLS, their thresholds, and one fix each?
8. How do you render 100,000 rows smoothly?
9. How do you know your app is slow for real users?
10. Your app goes from 1k to 1M users — walk through what you change.

Previous: [18 — Monolith and micro-frontends](18-monolith-and-micro-frontends.md) · Next: [20 — Extras and rapid-fire review](20-extras-and-rapid-fire.md)
