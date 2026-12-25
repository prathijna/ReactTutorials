# Stage 1 — From URL to rendered HTML and CSS

**Goal:** explain, in any depth the interviewer asks for, what happens from typing a
URL to seeing styled pixels — and use that knowledge to diagnose a slow page.

Core reading: [notes 01 — How the web works](../notes/01-how-the-web-works.md) and
[notes 02 — Inside the browser](../notes/02-browser-internals-and-rendering.md).

## 1. What this round tests

| Signal | What a strong answer shows |
|---|---|
| Structure | A clear sequence: network → document → parse → style → layout → paint → composite |
| Depth on demand | Can zoom into any step (DNS, TLS, CSSOM, compositor) without losing the thread |
| Cause and effect | Knows *why* CSS blocks rendering, *why* scripts block parsing, *why* transform is cheap |
| Practical use | Turns the theory into fixes: preload, defer, caching, CLS fixes, avoiding layout thrash |
| Tool fluency | Can point to where each step shows up in DevTools |

## 2. Learning ladder

### Level 0 — absolute basics

- **Client** asks, **server** answers. The browser is a client.
- A **URL** names a resource: scheme, host, path, query, fragment.
- **HTTP** is the request/response language: method + path + headers → status + headers + body.
- **HTML** is structure, **CSS** is presentation, **JS** is behavior.
- The browser downloads HTML, then the CSS/JS/images the HTML references.

Check yourself: label every part of `https://shop.example.com:443/p/42?ref=mail#reviews`.
Which part never reaches the server?

### Level 1 — the network journey

1. URL parsing, HSTS upgrade, cache/service-worker check.
2. DNS: browser → OS → resolver → root → TLD → authoritative.
3. TCP handshake, TLS handshake (or QUIC for HTTP/3).
4. HTTP request with cookies; CDN/load balancer/app server; response.
5. Status codes, `Content-Type`, `Cache-Control`, `Set-Cookie`.

Read: [notes 01 §2–§7](../notes/01-how-the-web-works.md#2-what-happens-when-you-type-a-url-and-press-enter).

### Level 2 — turning bytes into pixels (critical rendering path)

1. Bytes → characters → tokens → nodes → **DOM** (incremental; preload scanner looks ahead).
2. CSS → **CSSOM**. Render-blocking. Delays later classic scripts.
3. **Style**: match selectors, cascade, inherit → computed style per element.
4. **Layout**: geometry for each box (layout tree excludes `display: none`).
5. **Paint**: draw commands in stacking order.
6. **Composite**: layers rasterized into tiles (often on the GPU) and assembled into a frame.

Read: [notes 02 §4–§5](../notes/02-browser-internals-and-rendering.md#4-the-critical-rendering-path).

### Level 3 — what blocks what, and how to speed it up

| Resource | Blocks parsing? | Blocks rendering? | Fix |
|---|---|---|---|
| `<link rel="stylesheet">` in `<head>` | No (but blocks later scripts from running) | **Yes** | Small critical CSS, inline above-the-fold CSS, `media` attributes for non-matching sheets |
| Classic `<script src>` | **Yes** | Indirectly (nothing after it is parsed) | `defer`, `type="module"`, or `async` |
| `<script defer>` / module | No | No | Default for app code |
| Web fonts | No | Text may be invisible until loaded | `font-display: swap`, preload the main font |
| Images | No | No (but affect LCP and CLS) | Dimensions/`aspect-ratio`, `fetchpriority="high"` for the hero, lazy-load below the fold |

Also: HTTP caching, compression, HTTP/2 multiplexing, `preconnect`/`preload`,
Core Web Vitals (LCP, INP, CLS).

### Level 4 — browser architecture and rendering internals

- Multi-process model: browser, renderer (per site, sandboxed), GPU, network service.
- Renderer threads: main, compositor, raster, workers. Why one long task freezes the page.
- Reflow vs repaint vs composite-only; layout thrashing; `will-change`, `contain`,
  `content-visibility`.
- Frame budget (16.7 ms at 60 Hz); input → rAF → style → layout → paint → composite.
- bfcache, site isolation, `DOMContentLoaded` vs `load`.

## 3. Model answers at three depths

### 30-second version

> "The browser resolves the domain with DNS, opens a TCP and TLS connection, and sends
> an HTTP request. The server — often via a CDN — returns HTML. The browser parses the
> HTML into the DOM and the CSS into the CSSOM, combines them to compute styles, runs
> layout to get each box's geometry, paints, and composites layers on the GPU into the
> final frame. CSS blocks rendering and classic scripts block parsing, so we defer
> scripts and keep critical CSS small."

### 2-minute version — add these

- Caches checked first (service worker, HTTP cache); DNS answers cached by TTL.
- TLS 1.3 needs one round trip; HTTP/3 merges transport and TLS over QUIC.
- Response headers matter: `Content-Type`, `Cache-Control`, `Set-Cookie`, compression.
- The preload scanner discovers CSS/JS/images while the parser is blocked.
- The parser stops at a classic script, because the script might `document.write` or
  read the DOM; scripts also wait for preceding CSS because they might read styles.
- Layout is computed for visible boxes; `display: none` elements are skipped.
- Compositing happens on the compositor thread, which is why `transform`/`opacity`
  animations stay smooth even when the main thread is busy.
- `DOMContentLoaded` = DOM parsed + deferred scripts done; `load` = all sub-resources done.

### 5-minute deep dive — be ready to zoom into any one of

- **DNS**: recursive vs authoritative, TTL, DNS-prefetch.
- **Connection**: 3-way handshake, TLS certificate validation, session resumption.
- **HTTP caching**: `max-age`, `no-cache` vs `no-store`, `ETag` → `304`, hashed assets.
- **Parsing**: tokenizer states, error tolerance, `document.write` hazards.
- **CSS**: selector matching right-to-left, specificity, cascade layers.
- **Layout**: block/inline formatting, flex/grid algorithms, forced synchronous layout.
- **Paint/composite**: stacking contexts, layer promotion, rasterization tiles.
- **Performance**: LCP element discovery, render-blocking chains, CLS sources.

## 4. Follow-up questions interviewers chain

Answer each in 2–4 sentences. Answers are in the notes pages linked above.

1. Where can this flow be slow? Rank by typical impact.
2. Why is CSS render-blocking but not parser-blocking?
3. What does the preload scanner do, and what defeats it? (Resources injected by JS, CSS `@import` chains, images set via CSS background.)
4. `async` vs `defer` vs `type="module"` — which for analytics, which for the app bundle?
5. What triggers a reflow? Give three properties that only repaint, and two that only composite.
6. What is layout thrashing? Show the bad loop and the fix.
7. What does `304 Not Modified` mean and when does it happen?
8. Why can hashed JS be cached for a year but not `index.html`?
9. What is the difference between `DOMContentLoaded` and `load`? Which one does a React SPA care about?
10. How does the browser decide which process renders a page?
11. A page paints nothing for 3 seconds. How do you investigate?
12. LCP is 4.5 s. Walk through what you would check.
13. What causes CLS and how do you prevent it?
14. What happens differently on the *second* visit to the same page?
15. How does HTTP/2 change bundling strategy?

## 5. Hands-on labs

### Lab 1 — see the network steps

```powershell
nslookup example.com                 # DNS answer
curl.exe -I https://example.com      # status line and response headers only
curl.exe -w "dns:%{time_namelookup} connect:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}`n" -o NUL -s https://example.com
```

Explain each timing number out loud.

### Lab 2 — DevTools Network panel

1. Open any real site, DevTools → Network → disable cache → reload.
2. Click the document request → **Timing** tab: identify DNS lookup, initial connection,
   SSL, waiting for server response (TTFB), content download.
3. Look at the waterfall: which requests start late? Why (discovered late, waiting on
   CSS, injected by JS)?
4. Reload with cache enabled: which requests disappear, which become `304`?

### Lab 3 — watch rendering in the Performance panel

1. DevTools → Performance → record a page reload.
2. Find **Parse HTML**, **Recalculate Style**, **Layout**, **Paint**, **Composite Layers**.
3. Find the LCP marker. Which resource was it? What delayed it?

### Lab 4 — prove what blocks what

Save as `lab-server.cjs` anywhere outside work repos and run `node lab-server.cjs`, then
open `http://localhost:3000`.

```js
const http = require('node:http');

const html = (scriptAttr) => `<!doctype html>
<html>
<head>
  <link rel="stylesheet" href="/style.css?delay=2000">
</head>
<body>
  <h1>Heading before the script</h1>
  <script ${scriptAttr} src="/app.js?delay=4000"></script>
  <p>Paragraph after the script</p>
</body>
</html>`;

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const delay = Number(url.searchParams.get('delay') ?? 0);
  setTimeout(() => {
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'Content-Type': 'text/css' });
      return res.end('h1 { color: teal; }');
    }
    if (url.pathname === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      return res.end('console.log("paragraphs when script ran:", document.querySelectorAll("p").length);');
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html(url.pathname === '/defer' ? 'defer' : ''));
  }, delay);
}).listen(3000, () => console.log('Open http://localhost:3000 and http://localhost:3000/defer'));
```

Observe and explain:

| Page | Expected observation (timings approximate) |
|---|---|
| `/` | Nothing painted until the CSS arrives (~2 s). The paragraph appears only after the script (~4 s). Console logs `0` paragraphs. |
| `/defer` | Heading and paragraph appear once CSS arrives; the script runs later and logs `1`. |

Then try: move the `<link>` to the end of `<body>`, add `async`, add `media="print"`
to the stylesheet. Predict first, then verify.

### Lab 5 — layout thrashing

In DevTools on any page with many elements, run the bad and good loops from
[notes 02 §6](../notes/02-browser-internals-and-rendering.md#6-reflow-repaint-and-composite)
inside a Performance recording. Find the purple "Layout" blocks with forced-reflow warnings.

## 6. Practice set (graded)

1. **Draw** the full flow on paper in under 3 minutes, from memory.
2. **Explain** the 30-second answer, then the 2-minute answer, recorded.
3. **Teach** reflow vs repaint vs composite with one example each.
4. **Diagnose**: "First paint is slow on 3G." List five causes and five fixes.
5. **Diagnose**: "The page jumps while loading." Explain CLS causes and fixes.
6. **Optimize** an HTML head: given three stylesheets, two analytics scripts, one app
   bundle, a web font and a hero image, write the ideal `<head>`.

Reference answer for #6:

```html
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Product</title>
  <link rel="preconnect" href="https://cdn.example.com" crossorigin>
  <link rel="preload" href="https://cdn.example.com/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/img/hero.avif" as="image" fetchpriority="high">
  <style>/* small critical above-the-fold CSS inlined */</style>
  <link rel="stylesheet" href="/css/main.4c1d.css">
  <link rel="stylesheet" href="/css/print.9a2b.css" media="print">
  <script type="module" src="/js/app.7f3e.js"></script>
  <script async src="https://analytics.example.com/a.js"></script>
</head>
```

## 7. Common mistakes that lose points

- Jumping straight to React or the virtual DOM — the question is about the browser.
- Saying "JS is render-blocking" without distinguishing parser-blocking vs render-blocking.
- Forgetting caches (a second visit is a different story).
- Mixing up DOM and render tree (`display: none` is in the DOM, not in layout).
- Claiming `async` scripts run in order.
- Listing optimizations with no connection to which step they speed up.
- Talking for five minutes without checking which part the interviewer wants to go deeper on.

## 8. Exit gate — move to stage 2 when all are true

- [ ] I can draw the network + rendering flow from memory in under 3 minutes.
- [ ] I can give the 30-second and 2-minute answers without filler.
- [ ] I can answer at least 12 of the 15 follow-up questions correctly.
- [ ] I ran Lab 4 and can predict the result of each variation before running it.
- [ ] I can find TTFB, LCP, Layout and Paint events in DevTools on a real site.
- [ ] I can write the optimized `<head>` from the practice set and justify each line.

Next: [Stage 2 — JS trivia and polyfills](stage-2-js-trivia-and-polyfills.md)
