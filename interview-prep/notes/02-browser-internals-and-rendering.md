# 02 — Inside the browser: processes, parsing and rendering

The network gave the browser bytes. This page explains how a browser is built and how
it turns HTML, CSS and JS into pixels.

## 1. What a browser is made of

| Component | Job |
|---|---|
| User interface | Address bar, tabs, back/forward |
| Browser engine | Coordinates the UI and the rendering engine |
| **Rendering engine** | Parses HTML/CSS, lays out and paints (Blink, WebKit, Gecko) |
| **JavaScript engine** | Parses, compiles and runs JS (V8, JavaScriptCore, SpiderMonkey) |
| Networking | HTTP, DNS, caching, TLS |
| Storage | Cookies, localStorage, IndexedDB, Cache API |
| Graphics backend | Talks to the GPU/OS to draw |

| Browser | Rendering engine | JS engine |
|---|---|---|
| Chrome, Edge, Opera, Brave | Blink | V8 |
| Safari | WebKit | JavaScriptCore |
| Firefox | Gecko | SpiderMonkey |

Node.js and Deno use V8 too, which is why JS engine knowledge transfers to the server.

## 2. Multi-process architecture (Chromium as the example)

```mermaid
flowchart TB
  BP[Browser process<br/>UI, navigation, permissions, coordination]
  NS[Network service]
  GPU[GPU process<br/>draws composited frames]
  R1[Renderer process<br/>site A: Blink + V8]
  R2[Renderer process<br/>site B: Blink + V8]
  EXT[Extension / utility processes]
  BP --- NS
  BP --- GPU
  BP --- R1
  BP --- R2
  BP --- EXT
```

- **Browser process** — tabs, address bar, navigation, file/storage access, permissions.
- **Renderer process** — one per site (*site isolation*), sandboxed. Runs the DOM,
  CSS, layout and **your JavaScript**.
- **GPU process** — rasterizes and draws frames.
- **Network service** — all network requests.

Why multiple processes: **security** (a compromised renderer is sandboxed, and
site isolation helps against Spectre-style attacks), **stability** (one tab crashing
doesn't kill the browser) and **responsiveness**.

### Threads inside a renderer

| Thread | Does |
|---|---|
| **Main thread** | JS execution, DOM, style, layout, paint records, event handlers |
| Compositor thread | Assembles layers into frames, handles scrolling and transform/opacity animations |
| Raster threads | Turn paint records into pixels (tiles), often GPU-accelerated |
| Worker threads | Web Workers / Service Workers |

> **The key insight:** JS, style, layout and paint share the **main thread**. A 300 ms
> JavaScript task means 300 ms where the page can't respond to clicks or update.

## 3. Navigation flow

1. You type a URL; the browser process's UI thread starts navigation.
2. Network request; redirects followed; response headers inspected (`Content-Type`,
   safe browsing checks).
3. A renderer process is chosen or started (often in parallel with the network request).
4. **Commit**: the response stream is handed to the renderer; history updates.
5. The renderer parses, loads sub-resources and fires `DOMContentLoaded` then `load`.

Leaving a page fires `pagehide`/`visibilitychange`. Prefer those to `unload`, which is
unreliable and blocks the **back/forward cache (bfcache)** — the instant restore of
a page when you press Back.

## 4. The critical rendering path

```mermaid
flowchart LR
  H[HTML bytes] --> T[Tokens] --> N[Nodes] --> DOM[DOM tree]
  C[CSS bytes] --> CSSOM[CSSOM]
  DOM --> S[Style calc]
  CSSOM --> S
  S --> L[Layout<br/>geometry]
  L --> P[Paint<br/>display lists]
  P --> CO[Composite<br/>layers, raster, GPU]
  CO --> PX[Pixels]
```

1. **Parse HTML → DOM.** Incremental and error-tolerant. A **preload scanner** looks
   ahead and starts downloading images/CSS/JS while the main parser is blocked.
2. **Parse CSS → CSSOM.** CSS is **render-blocking** (no paint until stylesheets in
   `<head>` load — prevents a flash of unstyled content). It also blocks **execution**
   of later classic scripts, because a script might read computed styles.
3. **Style calculation** — cascade, specificity and inheritance resolve each
   element's computed style.
4. **Layout (reflow)** — compute size and position of every box. The layout tree
   excludes `display: none` elements and includes pseudo-elements such as `::before`.
5. **Paint** — record drawing operations (backgrounds, borders, text) in stacking order.
6. **Composite** — split into layers, rasterize tiles (raster threads/GPU) and
   assemble the frame on the compositor thread.

`visibility: hidden` keeps layout space; `display: none` removes the box from layout.

## 5. How scripts affect parsing

| Tag | Download | Executes | Order | Blocks parser |
|---|---|---|---|---|
| `<script src>` | Blocks parsing | Immediately when downloaded | Document order | **Yes** |
| `<script async>` | In parallel | As soon as downloaded | **Not guaranteed** | Only while executing |
| `<script defer>` | In parallel | After HTML parsed, before `DOMContentLoaded` | Document order | No |
| `<script type="module">` | In parallel (with its imports) | Deferred by default | Document order | No |
| `<script type="module" async>` | In parallel | As soon as module graph ready | Not guaranteed | Only while executing |

```
classic : parse ██ [fetch ▓▓][exec ▒▒] ██████ parse continues
async   : parse ████████[exec ▒▒]███████       (fetch ran in parallel)
defer   : parse ███████████████████ [exec ▒▒]  -> DOMContentLoaded
```

Rules of thumb: app bundles use `defer` or `type="module"`; independent third-party
scripts (analytics) use `async`.

**Events:**

- `DOMContentLoaded` — HTML parsed and deferred scripts executed. Images may still load.
- `load` — everything including images, iframes and stylesheets has loaded.

**Resource hints:**

```html
<link rel="preconnect" href="https://api.example.com">      <!-- DNS + TCP + TLS early -->
<link rel="dns-prefetch" href="https://cdn.example.com">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="modulepreload" href="/assets/route-chunk.js">
<link rel="prefetch" href="/assets/next-page.js">           <!-- low priority, future navigation -->
<img src="hero.webp" fetchpriority="high" alt="Product hero">
```

## 6. Reflow, repaint and composite

| Change | Work triggered | Cost |
|---|---|---|
| Geometry: `width`, `height`, `top`, `margin`, `font-size`, adding nodes | Style → **Layout** → Paint → Composite | Highest |
| Visual only: `color`, `background`, `box-shadow`, `visibility` | Style → **Paint** → Composite | Medium |
| `transform`, `opacity` (on a composited layer) | **Composite** only | Lowest — animate these |

### Layout thrashing (forced synchronous layout)

Reading a layout property after a write forces the browser to recompute layout
**immediately** instead of once per frame.

```js
// Bad: write, then read inside the loop -> layout recalculated every iteration
for (const box of boxes) {
  box.style.width = box.offsetWidth + 10 + 'px';
}

// Good: batch all reads, then all writes -> one layout
const widths = boxes.map(box => box.offsetWidth);
boxes.forEach((box, i) => {
  box.style.width = widths[i] + 10 + 'px';
});
```

Properties and methods that can force layout: `offsetWidth/Height/Top`,
`clientWidth`, `scrollTop`, `getBoundingClientRect()`, `getComputedStyle()` (layout
properties), `innerText`, `scrollIntoView()`, `focus()`.

Other tools: `requestAnimationFrame` for visual writes, `will-change: transform`
(sparingly — it costs memory), CSS `contain`, `content-visibility: auto` to skip
rendering offscreen sections.

## 7. Frames and responsiveness

- At 60 Hz the browser has ~16.7 ms per frame (8.3 ms at 120 Hz) — and your JS gets
  only part of it.
- Frame order (simplified): input events → `requestAnimationFrame` callbacks → style
  → layout → paint → composite.
- A **long task** is any main-thread task over 50 ms. Long tasks hurt **INP**
  (Interaction to Next Paint), a Core Web Vital.
- Smooth scrolling can continue on the compositor thread even if JS is busy — unless
  a non-passive `wheel`/`touchmove` listener makes the browser wait for JS.

```js
window.addEventListener('touchmove', onMove, { passive: true }); // won't block scrolling
```

## 8. Where JavaScript runs in a browser

| Context | Thread | DOM access | Use |
|---|---|---|---|
| Window (page) | Main | Yes | UI, events |
| Dedicated Web Worker | Separate | No | CPU-heavy work: parsing, image processing |
| Shared Worker | Separate, shared by same-origin tabs | No | Shared connections |
| Service Worker | Separate, event-driven, can be stopped any time | No | Network proxy, offline, push |
| Worklets (Audio, Paint) | Specialized | No | Low-level rendering/audio hooks |

Workers communicate through `postMessage` (structured clone copy), **transferable**
objects (ownership moves without copying) or `SharedArrayBuffer` (requires
cross-origin isolation headers).

## 9. Interview checks

1. Why does a browser use multiple processes?
2. Walk through DOM → CSSOM → style → layout → paint → composite.
3. Why is CSS render-blocking? Why can CSS delay a script?
4. `async` vs `defer` vs `type="module"`?
5. `DOMContentLoaded` vs `load`?
6. Which CSS properties should you animate and why?
7. What is layout thrashing and how do you fix it?
8. Why does a long JS task freeze clicks and animations?
9. `display: none` vs `visibility: hidden` vs `opacity: 0`?
10. When would you use a Web Worker vs a Service Worker?

Previous: [01 — How the web works](01-how-the-web-works.md) · Next: [03 — JS engine and execution](03-js-engine-and-execution.md)
