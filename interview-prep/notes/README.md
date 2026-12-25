# Frontend Engineering Notes — browser → language → apps → architecture

Read these pages **in order**. Each one builds on the previous: first how the web and
browser work, then how JavaScript executes and schedules work, then the language itself,
then browser APIs, then building applications (vanilla → library), and finally
architecture, scaling, micro-frontends and deployment.

Every page follows the same shape: **concept → how it works inside → code → traps →
interview checks**. If you can answer a page's interview checks out loud without
looking, move on.

```mermaid
flowchart LR
  A[Web and browser<br/>01-02] --> B[Engine and event loop<br/>03-04]
  B --> C[Language<br/>05-11]
  C --> D[DOM and browser APIs<br/>12-13]
  D --> E[Vanilla to React<br/>14]
  E --> F[Architecture and state<br/>15]
  F --> G[SPA, MPA, rendering<br/>16]
  G --> H[Backend communication<br/>17]
  H --> I[Micro-frontends<br/>18]
  I --> J[Build, deploy, scale<br/>19]
  J --> K[Extras and rapid fire<br/>20]
```

## Part 0 — Start here if the language basics feel shaky

| # | Page | You should be able to explain |
|---|---|---|
| 00 | [JavaScript basics from scratch](00-javascript-basics-from-scratch.md) | Variables, types, coercion, functions, scope, closures, `this`, objects, every array method, classes, async, errors, modules, DOM events |

## Part 1 — How the web and the browser work

| # | Page | You should be able to explain |
|---|---|---|
| 01 | [How the web works](01-how-the-web-works.md) | URL → DNS → TCP/TLS → HTTP → response, caching, cookies, CORS |
| 02 | [Inside the browser](02-browser-internals-and-rendering.md) | Processes, parsing, critical rendering path, reflow/repaint, script loading |

## Part 2 — How JavaScript executes

| # | Page | You should be able to explain |
|---|---|---|
| 03 | [JS engine and execution](03-js-engine-and-execution.md) | V8 pipeline, hidden classes, GC, execution context, hoisting, scope, closures, `this` |
| 04 | [Event loop and scheduling](04-event-loop-and-scheduling.md) | Tasks vs microtasks, rendering steps, rAF, batching, yielding, output puzzles |

## Part 3 — The language

| # | Page | You should be able to explain |
|---|---|---|
| 05 | [Values, types and objects](05-values-types-and-objects.md) | Primitive vs reference, coercion, equality, object methods, descriptors, copying |
| 06 | [Control flow and collections](06-control-flow-and-collections.md) | Conditions, loops, arrays, Map, Set, WeakMap, strings, complexity |
| 07 | [Functions and functional programming](07-functions-and-functional-programming.md) | Functions as objects, closures, HOFs, currying, composition, purity |
| 08 | [Prototypes, classes and OOP](08-prototypes-classes-and-oop.md) | Prototype chain, `new`, inheritance, classes, OOP vs FP |
| 09 | [Asynchronous JavaScript](09-async-javascript.md) | Callbacks, promises, async/await, combinators, concurrency, retries, batching |
| 10 | [Iterators and generators](10-iterators-and-generators.md) | Iteration protocol, generators, async iteration |
| 11 | [Polyfills and utilities](11-polyfills-and-utilities.md) | Writing map/filter/reduce/bind/Promise.all, deepClone, deepEqual, debounce |

## Part 4 — The browser platform

| # | Page | You should be able to explain |
|---|---|---|
| 12 | [DOM, events and vanilla components](12-dom-events-and-vanilla-components.md) | DOM APIs, event phases, delegation, observers, vanilla and Web Components |
| 13 | [BOM, storage and device APIs](13-bom-storage-and-device-apis.md) | Storage, permissions, camera/mic, location, clipboard, color picker, Bluetooth |

## Part 5 — Building applications

| # | Page | You should be able to explain |
|---|---|---|
| 14 | [From vanilla JS to React](14-from-vanilla-to-react.md) | Why libraries exist, virtual DOM, Fiber, render/commit, batching, signals |
| 15 | [Architecture, patterns and state](15-architecture-patterns-and-state.md) | Component/design patterns, state categories, central store, cross-app communication |
| 16 | [SPA, MPA, routing and rendering](16-spa-mpa-routing-and-rendering.md) | Full reload vs client routing, React Router, code splitting, CSR/SSR/SSG/RSC |
| 17 | [Talking to the backend](17-backend-communication.md) | fetch, REST, GraphQL, WebSocket, SSE, polling, auth, API client design |

## Part 6 — Scale and delivery

| # | Page | You should be able to explain |
|---|---|---|
| 18 | [Monolith and micro-frontends](18-monolith-and-micro-frontends.md) | When to split, Module Federation, assembling, communication, deployment |
| 19 | [Build, deploy and scale](19-build-deploy-and-scale.md) | Bundling, CI/CD, caching, CDN, performance at scale, observability |
| 20 | [Extras and rapid-fire review](20-extras-and-rapid-fire.md) | Security, a11y, PWA, workers, CSS essentials, final question list |

## How to study each page

1. Read once quickly. Then close it and explain the main diagram on paper.
2. Retype every code block from memory and run it (browser console or `node`).
3. Answer the **Interview checks** aloud in under 60 seconds each.
4. Log weak spots in the tracker in [PLAN.md](../PLAN.md).

Related material in this kit: [question bank](../question-bank/01-javascript.md),
[polyfill drills](../drills/polyfills.js), [output prediction](../drills/output-prediction.md),
[machine coding](../machine-coding/README.md).

> Browser support notes reflect the state of major browsers around late 2026. For
> newer APIs, always **feature-detect** and check MDN or caniuse before relying on them.
