# 04 — The event loop, scheduling and batching

JavaScript runs on one thread, yet a page fetches data, runs timers, animates and
responds to clicks "at the same time". The **event loop** is the host's scheduler that
makes this work.

## 1. The model

```mermaid
flowchart LR
  subgraph Engine
    CS[Call stack]
  end
  subgraph Host[Browser]
    WA[Web APIs<br/>timers, fetch, DOM events]
    TQ[Task queues<br/>timers, I/O, UI events, messages]
    MQ[Microtask queue<br/>promise reactions, queueMicrotask, MutationObserver]
    R[Rendering<br/>rAF, style, layout, paint]
  end
  CS -- setTimeout / fetch / addEventListener --> WA
  WA -- callback ready --> TQ
  CS -- promise settles --> MQ
  TQ -- one task when stack empty --> CS
  MQ -- all microtasks after each task --> CS
  CS -. frame due .-> R
```

| Piece | What lives there |
|---|---|
| **Call stack** | The JS currently executing |
| **Web APIs** | Timers, network, event listeners — waiting happens here, off the JS stack |
| **Task (macrotask) queues** | `setTimeout`/`setInterval`, user input events, network callbacks, `MessageChannel`, `postMessage` |
| **Microtask queue** | `.then/.catch/.finally` reactions, `await` continuations, `queueMicrotask`, `MutationObserver` |
| **Rendering steps** | `requestAnimationFrame` callbacks, style, layout, paint |

## 2. The algorithm (browser, simplified)

```
loop forever:
  1. Pick the oldest task from a task queue (browser chooses which queue) and run it to completion.
  2. Run ALL microtasks, including microtasks added while draining, until the queue is empty.
  3. If it's time to render (~every 16.7ms at 60Hz and something changed):
       a. run requestAnimationFrame callbacks
       b. style → layout → paint → composite
  4. If idle time remains, run requestIdleCallback callbacks.
```

Consequences:

- **Run to completion**: nothing interrupts a running function — not a timer, not a click.
- **Microtasks before the next task**: a resolved promise's `.then` always beats `setTimeout(fn, 0)`.
- **Microtasks before rendering**: an infinite microtask loop freezes the page (it
  never reaches render). An infinite `setTimeout` loop does not freeze it.
- **One task per turn**: rendering can happen between two timers but not between
  two microtasks.

## 3. Output puzzles (cover the answers, then check)

### Puzzle 1 — the classic

```js
console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
queueMicrotask(() => console.log('4'));
console.log('5');
```

**Answer:** `1 5 3 4 2` — sync first, then microtasks in queue order, then the task.

### Puzzle 2 — async/await

```js
async function a() {
  console.log('a1');
  await b();
  console.log('a2');
}
async function b() {
  console.log('b');
}

console.log('start');
setTimeout(() => console.log('timeout'), 0);
a();
Promise.resolve().then(() => console.log('p1'));
console.log('end');
```

**Answer:** `start a1 b end a2 p1 timeout`. An async function runs **synchronously
until its first `await`**. The code after `await` is a microtask queued before `p1`.

### Puzzle 3 — the promise executor is synchronous

```js
new Promise(resolve => {
  console.log('executor');
  resolve();
  console.log('after resolve');
}).then(() => console.log('then'));
console.log('sync');
```

**Answer:** `executor after resolve sync then`. `resolve()` doesn't stop the function.

### Puzzle 4 — microtasks inside tasks

```js
setTimeout(() => console.log('t1'), 0);
setTimeout(() => {
  console.log('t2');
  Promise.resolve().then(() => console.log('micro in t2'));
}, 0);
setTimeout(() => console.log('t3'), 0);
```

**Answer:** `t1 t2 micro in t2 t3` — microtasks drain after **each** task.

### Puzzle 5 — tasks scheduled from microtasks

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve()
  .then(() => {
    console.log('C');
    setTimeout(() => console.log('D'), 0);
  })
  .then(() => console.log('E'));
console.log('F');
```

**Answer:** `A F C E B D`.

### Puzzle 6 — interleaved chains

```js
Promise.resolve().then(() => console.log(1)).then(() => console.log(2));
Promise.resolve().then(() => console.log(3)).then(() => console.log(4));
```

**Answer:** `1 3 2 4`. Each `.then` is queued only when the previous step settles,
so the two chains alternate.

### Puzzle 7 — await vs then chain

```js
async function one() {
  console.log('one-start');
  await undefined;
  console.log('one-after-1');
  await undefined;
  console.log('one-after-2');
}
one();
Promise.resolve().then(() => console.log('p1')).then(() => console.log('p2'));
```

**Answer:** `one-start one-after-1 p1 one-after-2 p2`. Each `await` costs one microtask hop.

### Puzzle 8 — nested microtasks starve tasks

```js
setTimeout(() => console.log('timeout'), 0);
queueMicrotask(() => {
  console.log('m1');
  queueMicrotask(() => console.log('m2'));
});
```

**Answer:** `m1 m2 timeout`. Newly added microtasks run in the same drain.

### Puzzle 9 — resolving with a promise costs extra ticks (advanced)

```js
const p = Promise.resolve();
new Promise(resolve => resolve(p)).then(() => console.log('outer'));
p.then(() => console.log('a')).then(() => console.log('b')).then(() => console.log('c'));
```

**Answer:** `a b outer c`. Resolving a promise with another thenable schedules a job
that calls `p.then(...)` (tick 1), whose reaction resolves the outer promise (tick 2),
then `outer` runs (tick 3). The same effect happens with `return somePromise` inside a
`.then`, and similar extra hops occur for `return somePromise` in an async function.

### Puzzle 10 — user click vs `element.click()`

```js
button.addEventListener('click', () => {
  Promise.resolve().then(() => console.log('micro 1'));
  console.log('listener 1');
});
button.addEventListener('click', () => {
  Promise.resolve().then(() => console.log('micro 2'));
  console.log('listener 2');
});
```

- **Real user click:** `listener 1, micro 1, listener 2, micro 2` — the stack empties
  after each listener, so microtasks run between them.
- **`button.click()` from a script:** `listener 1, listener 2, micro 1, micro 2` — the
  calling script is still on the stack, so microtasks wait.

### Puzzle 11 — rAF vs timeout

```js
setTimeout(() => console.log('timeout'));
requestAnimationFrame(() => console.log('raf'));
Promise.resolve().then(() => console.log('micro'));
```

**Answer:** `micro` first. The order of `timeout` and `raf` is **not guaranteed** — it
depends on when the next frame is due. Saying that clearly is the right interview answer.

More drills: [drills/output-prediction.md](../drills/output-prediction.md).

## 4. Scheduling APIs — which one to use

| API | Queue | Runs | Typical use |
|---|---|---|---|
| `Promise.then`, `queueMicrotask` | Microtask | Right after the current task, before rendering | Follow-up work, batching within a tick |
| `setTimeout(fn, 0)` | Task (timer) | After at least `delay`; nested timers (5+ levels) are clamped to ≥4 ms; heavily throttled in background tabs | Defer, yield to the browser |
| `setInterval` | Task | Repeatedly; can drift and pile up | Prefer recursive `setTimeout` |
| `MessageChannel` | Task | ASAP, without timer clamping | Library schedulers (React's scheduler uses it) |
| `requestAnimationFrame` | Rendering step | Once before the next paint; paused in hidden tabs | Visual updates, animations, measuring then writing |
| `requestIdleCallback` | Idle period | When the browser is idle (`timeout` option forces it) | Low-priority work like analytics; **not in Safari** — feature-detect |
| `scheduler.postTask` | Prioritized task | `user-blocking` / `user-visible` / `background` | Priority scheduling — feature-detect |
| `scheduler.yield()` | Prioritized continuation | Yields, then resumes ahead of other queued tasks | Breaking up long tasks — feature-detect |
| Web Worker | Another thread | In parallel | CPU-heavy work off the main thread |

### Accurate repeating timer

```js
function every(ms, fn) {
  let timer;
  let expected = performance.now() + ms;
  const tick = () => {
    fn();
    expected += ms;
    timer = setTimeout(tick, Math.max(0, expected - performance.now())); // corrects drift
  };
  timer = setTimeout(tick, ms);
  return () => clearTimeout(timer);
}
```

## 5. Keeping the UI responsive: breaking up long tasks

A long loop blocks input and painting until it ends. Yield periodically:

```js
function yieldToMain() {
  if (globalThis.scheduler?.yield) return scheduler.yield();
  return new Promise(resolve => setTimeout(resolve, 0));
}

async function processAll(items, handle) {
  let lastYield = performance.now();
  for (const item of items) {
    handle(item);
    if (performance.now() - lastYield > 10) {   // small budget keeps input snappy
      await yieldToMain();
      lastYield = performance.now();
    }
  }
}
```

Other options: move the work to a **Web Worker**, virtualize lists, debounce input,
or use React's `useTransition` / `useDeferredValue` for non-urgent rendering.

## 6. Batching

Batching = **collect many updates, apply them once**. It appears at several levels:

1. **Browser rendering** — style changes made within one task are rendered together
   in the next frame (unless you force layout by reading geometry; see page 02).
2. **Microtask batching** — coalesce many calls in the same tick into one flush:

```js
function createBatcher(flush) {
  let queue = [];
  let scheduled = false;
  return function enqueue(item) {
    queue.push(item);
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      const items = queue;
      queue = [];
      scheduled = false;
      flush(items);
    });
  };
}

const track = createBatcher(events => console.log('send once:', events));
track('click'); track('scroll'); track('view');  // send once: ['click', 'scroll', 'view']
```

3. **Frame batching** — coalesce high-frequency events (scroll, pointermove) into one
   update per frame:

```js
let pending = false;
let lastY = 0;
window.addEventListener('scroll', () => {
  lastY = window.scrollY;
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    header.classList.toggle('compact', lastY > 100);
  });
}, { passive: true });
```

4. **React automatic batching (React 18+)** — multiple state updates in the same event
   handler, timeout or promise callback produce **one** re-render. `flushSync` forces a
   synchronous update when you truly need it (e.g., before measuring the DOM).
5. **Network batching** — combine many small requests into one (DataLoader pattern,
   [page 09](09-async-javascript.md)).

## 7. How React schedules work (overview)

- Updates are given a priority (**lanes**): discrete input (click, typing) is urgent;
  transitions are not.
- Rendering is split into small units of work (**Fiber** nodes). In concurrent
  rendering React works in short slices (about 5 ms), checks whether it should yield,
  and continues in a new task scheduled through `MessageChannel`.
- An urgent update can interrupt an in-progress transition render; the half-done work
  is thrown away and restarted later.
- The **commit** phase (DOM mutations) is always synchronous and not interruptible.

Details: [page 14](14-from-vanilla-to-react.md).

## 8. Node.js event loop (differences to know)

Node uses libuv with phases:

```
timers → pending callbacks → idle/prepare → poll (I/O) → check (setImmediate) → close callbacks
```

- `process.nextTick` callbacks run **before** promise microtasks (in CommonJS code).
- `setTimeout(fn, 0)` vs `setImmediate` in the main module: order is not deterministic.
  Inside an I/O callback, `setImmediate` always runs first.
- Microtasks drain between each callback (Node 11+), matching browsers.

## 9. Interview checks

1. Draw the event loop. Where do Web APIs, tasks and microtasks fit?
2. Why does `Promise.then` run before `setTimeout(fn, 0)`?
3. Can microtasks block rendering? Can tasks?
4. Where does `requestAnimationFrame` run relative to tasks and paint?
5. Why isn't `setTimeout(fn, 0)` really 0 ms?
6. How would you process 100,000 items without freezing the UI?
7. What is batching? Give three levels at which it happens.
8. Why would a scheduler use `MessageChannel` instead of `setTimeout`?
9. Explain Puzzle 10 (user click vs `element.click()`).
10. `process.nextTick` vs `setImmediate` vs `Promise.then` in Node?

Previous: [03 — JS engine and execution](03-js-engine-and-execution.md) · Next: [05 — Values, types and objects](05-values-types-and-objects.md)
