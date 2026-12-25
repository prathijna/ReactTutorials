# 16 — Multi-page vs single-page apps, routing and rendering strategies

## 1. The traditional multi-page application (MPA)

Every link is a request for a **new HTML document**. The server builds the full page.

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser
  participant S as Server
  U->>B: clicks "Blog"
  B->>S: GET /blog
  Note over B: current page is unloaded<br/>(blank / white flash, JS state lost)
  S->>S: query DB, render full HTML with template
  S-->>B: complete HTML for /blog
  B->>S: CSS / JS / images (mostly from cache)
  B->>B: parse, build DOM, layout, paint
  B-->>U: blog page visible
```

Characteristics:

- Each navigation = full document load: the old page is torn down, JS memory is
  reset, then the new page is parsed and painted.
- Great first load and SEO (HTML arrives ready), simple mental model, works without JS.
- Each click repeats work (header, footer, layout re-sent and re-rendered); app-like
  transitions and persistent client state (an audio player that keeps playing) are hard.

## 2. The single-page application (SPA)

The server sends **one HTML shell** and a JavaScript bundle. From then on, JS renders
pages **in the browser** and only fetches **data** (JSON).

```mermaid
sequenceDiagram
  participant U as User
  participant B as Browser (React app)
  participant CDN as Static host / CDN
  participant API as API server
  U->>B: opens example.com
  B->>CDN: GET / (any path)
  CDN-->>B: index.html (empty div#root + script tags)
  B->>CDN: GET app.[hash].js
  B->>B: JS runs, router reads URL, renders Home
  B->>API: GET /api/home
  API-->>B: JSON
  U->>B: clicks "Blog" link
  B->>B: router intercepts click, history.pushState('/blog')
  Note over B: NO document request — page never goes blank
  B->>CDN: GET blog.[hash].js (only if code-split and not yet loaded)
  B->>API: GET /api/posts
  API-->>B: JSON
  B->>B: React renders Blog, updates only changed DOM
```

### Getting the mental model exactly right

- **First load**: HTML is nearly empty; the browser downloads JS, JS **computes** the
  page and creates DOM elements on the client.
- **Navigation**: no new HTML document is requested. The router changes the URL with
  the History API and renders the matching components. The layout, header, open
  sockets and in-memory state survive.
- **What is downloaded on navigation?**
  - Without code splitting: **nothing but data** — the whole app's JS came on first load.
  - With route-based code splitting: the **route's JS chunk the first time** you visit
    it (then it's cached), plus data.
- **Refresh or deep link** (`example.com/blog` typed directly): the browser *does*
  ask the server for `/blog`. The static server must be configured to return
  `index.html` for unknown paths (**SPA fallback/rewrite**); then the router reads the
  URL and renders Blog. Without the rewrite → 404.

```nginx
# Nginx SPA fallback
location / {
  try_files $uri $uri/ /index.html;
}
```

### MPA vs SPA

| | MPA | SPA |
|---|---|---|
| Navigation | Full document load | Client-side render, no reload |
| First load | Fast, HTML ready | Slower: HTML → JS download → execute → fetch data → render |
| Subsequent navigation | Repeats full load | Fast, only data (+ maybe a chunk) |
| SEO / link previews | Excellent | Weaker without SSR (crawlers must run JS; social previews often don't) |
| Client state across pages | Lost on each navigation | Persists |
| Server | Renders HTML per request | Static files + JSON API |
| Complexity | Lower | Routing, code splitting, state, data caching on client |
| Typical stack | Rails, Django, Laravel, Spring MVC + templates, Astro | React/Vue/Angular + router |

## 3. How client-side routing works (no library)

Two browser features make it possible:

1. `history.pushState(state, '', url)` changes the URL **without** a request.
2. The `popstate` event fires when the user presses Back/Forward.

```js
const routes = {
  '/': () => '<h1>Home</h1>',
  '/blog': () => '<h1>Blog</h1>',
  '/about': () => '<h1>About</h1>',
};

function render() {
  const view = routes[location.pathname] ?? (() => '<h1>Not found</h1>');
  document.querySelector('#app').innerHTML = view();   // static templates only
}

// Intercept same-origin link clicks
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || link.origin !== location.origin || link.target === '_blank') return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return; // new tab etc.
  event.preventDefault();               // stop the browser's full page load
  history.pushState({}, '', link.href); // update the address bar, add history entry
  render();
});

window.addEventListener('popstate', render); // back/forward buttons
render();                                    // initial URL (deep links)
```

| | History routing `/blog` | Hash routing `/#/blog` |
|---|---|---|
| URL | Clean | Has `#` |
| Server config | Needs SPA fallback rewrite | None — the hash is never sent to the server |
| SEO | Better | Poor |
| Use | Default | Static hosting without rewrite control, legacy |

The newer **Navigation API** (`navigation.addEventListener('navigate', …)`) centralizes
this interception; feature-detect before using it.

## 4. Why we use React Router

Routing by hand misses many details. React Router (v7, package `react-router`) gives:

- URL → component tree mapping with **nested layouts** (`<Outlet />`),
- `<Link>`/`useNavigate` that intercept navigation correctly (modifier keys, `target`),
- params (`/blog/:slug`), search params, 404/error routes, redirects,
- **data loading** per route (`loader`) and mutations (`action`) — fetching starts in
  parallel with code loading, avoiding waterfalls,
- **lazy routes** for code splitting, pending UI, scroll restoration,
- the URL as the source of truth: shareable, bookmarkable, Back/Forward work.

```jsx
import { createBrowserRouter, RouterProvider, Link, Outlet, useLoaderData } from 'react-router';

function Layout() {
  return (
    <>
      <nav>
        <Link to="/">Home</Link> <Link to="/blog">Blog</Link> <Link to="/about">About</Link>
      </nav>
      <main><Outlet /></main>           {/* child route renders here; nav never re-mounts */}
    </>
  );
}

function Post() {
  const post = useLoaderData();
  return <article><h1>{post.title}</h1></article>;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: 'blog', lazy: () => import('./routes/blog') },  // module exports Component (+ loader)
      {
        path: 'blog/:slug',
        element: <Post />,
        loader: ({ params }) => fetch(`/api/posts/${params.slug}`).then(r => r.json()),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')).render(<RouterProvider router={router} />);
```

## 5. Code splitting

Split the bundle so users download only what the current route needs.

```jsx
import { lazy, Suspense } from 'react';

const Reports = lazy(() => import('./features/reports/ReportsPage'));   // separate chunk

<Suspense fallback={<PageSkeleton />}>
  <Reports />
</Suspense>

// Prefetch likely next routes when the user shows intent
<Link to="/reports" onMouseEnter={() => import('./features/reports/ReportsPage')}>Reports</Link>
```

Where to split: **routes** first, then heavy rarely used components (charts, rich
text editors, PDF viewers), then large libraries loaded on demand. Inspect bundles with
a visualizer (`rollup-plugin-visualizer`, `webpack-bundle-analyzer`).

## 6. Rendering strategies

| Strategy | HTML generated | Pros | Cons | Fits |
|---|---|---|---|---|
| **CSR** (client-side rendering) | In the browser | Simple hosting (static), rich interactivity | Slow first paint, SEO weaker, big JS | Dashboards, apps behind login |
| **SSR** (server-side rendering) | Per request on server, then **hydrated** | Fast first content, SEO, fresh data | Server cost, TTFB depends on data, hydration cost | E-commerce, personalized pages |
| **SSG** (static generation) | At build time | Fastest, CDN-cacheable, cheap | Stale until rebuild, long builds for many pages | Docs, blogs, marketing |
| **ISR** (incremental static regeneration) | Build time + regenerated in background after a revalidate period | SSG speed with fresher data | Framework/host specific, brief staleness | Catalogs, news |
| **Streaming SSR** | Server sends HTML in chunks as data resolves (`Suspense`) | Faster first byte and progressive display | More complex | Pages with slow sections |
| **React Server Components** | Server components render on server; only client components ship JS | Less JS, direct data access, secrets stay on server | Requires a framework; new mental model | Next.js App Router apps |
| **Islands** | Static HTML with isolated interactive "islands" hydrated separately | Minimal JS | Cross-island state is harder | Content sites (Astro) |

### Hydration

SSR sends HTML that **looks** interactive but isn't until JS loads. **Hydration** =
React attaches event handlers and state to the existing server HTML instead of
re-creating it.

```
SSR timeline:  request → HTML painted (visible) → JS downloads → hydrate → interactive
CSR timeline:  request → empty shell → JS downloads → render → visible + interactive
```

**Hydration mismatch**: the client's first render must match the server HTML.
Common causes: `Date.now()`/`Math.random()` in render, reading `window` or
`localStorage` during render, locale/timezone differences, invalid HTML nesting.
Move browser-only logic into `useEffect`.

### Server Components (Next.js App Router example)

```tsx
// app/products/[id]/page.tsx — Server Component by default: runs only on the server
export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await db.product.findById(id);   // direct DB access; no API round trip
  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <AddToCartButton productId={product.id} />   {/* client island */}
    </main>
  );
}
```

```tsx
// AddToCartButton.tsx
'use client';                                       // this component ships JS and can use state
import { useState } from 'react';

export function AddToCartButton({ productId }: { productId: string }) {
  const [added, setAdded] = useState(false);
  return <button onClick={() => { addToCart(productId); setAdded(true); }}>{added ? 'Added' : 'Add to cart'}</button>;
}
```

## 7. Modern multi-page apps are back (and good)

MPAs never went away (Rails/Hotwire, Laravel, Django + htmx, Astro). Browsers now
close much of the UX gap:

- **bfcache** — instant Back/Forward.
- **Speculation Rules** (Chromium) — prerender likely next pages:

```html
<script type="speculationrules">
  { "prerender": [{ "where": { "href_matches": "/products/*" }, "eagerness": "moderate" }] }
</script>
```

- **Cross-document View Transitions** (Chromium, Safari) — animated page-to-page
  transitions with one CSS rule; browsers without support just navigate normally:

```css
@view-transition { navigation: auto; }
```

## 8. Choosing an approach

| Product | Good default |
|---|---|
| Marketing site, blog, docs | SSG / islands (Astro, Next static) |
| E-commerce storefront | SSR/ISR + streaming, or RSC; client islands for cart |
| Logged-in dashboard / internal tool | SPA (Vite + React Router + TanStack Query) |
| Highly interactive editor (Figma-like) | SPA, heavy client state, workers |
| Mixed public + app areas | Hybrid framework (Next.js, React Router framework mode) per-route choice |

Say the trade-offs explicitly: SEO needs, first-load speed, server cost, team skills,
hosting constraints, how dynamic and personalized the data is.

## 9. Interview checks

1. Walk through what happens on a link click in an MPA vs an SPA.
2. Why doesn't an SPA page go blank on navigation?
3. On SPA navigation, what is downloaded? How does code splitting change that?
4. Why does refreshing `/blog` 404 on some SPA deployments, and how do you fix it?
5. Build a tiny router with `pushState` and `popstate`.
6. Hash routing vs history routing?
7. Why use React Router instead of your own router?
8. CSR vs SSR vs SSG vs ISR — pick one for a blog, a dashboard and a store.
9. What is hydration? What causes hydration mismatches?
10. What are React Server Components and how do they reduce JS?
11. Name browser features that make MPAs feel like SPAs.

Previous: [15 — Architecture, patterns and state](15-architecture-patterns-and-state.md) · Next: [17 — Talking to the backend](17-backend-communication.md)
