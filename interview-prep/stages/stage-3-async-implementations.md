# Stage 3 — Implement async JavaScript yourself

**Goal:** build promises and async control-flow utilities from scratch, explain exactly
when each callback runs, and test async code deterministically.

Prerequisite: Stage 2 gate. Core reading: [notes 04 — Event loop](../notes/04-event-loop-and-scheduling.md)
and [notes 09 — Async JavaScript](../notes/09-async-javascript.md).

## 1. What this round tests

| Signal | Evidence |
|---|---|
| Mental model | You can say which queue (task/microtask) each callback lands in |
| Correctness | Ordering, error propagation, settle-once, no lost rejections |
| Resource hygiene | Timers cleared, requests aborted, no unbounded memory |
| API design | Sensible signatures (`signal`, options objects), returns promises |
| Testing | Fake timers, deterministic ordering checks |

## 2. Learning ladder

| Level | Topic | Read / do |
|---|---|---|
| 0 | Callbacks, timers, why async exists, callback hell, inversion of control | [notes 09 §1–§2](../notes/09-async-javascript.md#2-callbacks) |
| 1 | Promise states, executor is sync, chaining rules, `catch`/`finally` | [notes 09 §3](../notes/09-async-javascript.md#3-promises) |
| 2 | Event loop order: tasks, microtasks, rendering, `await` hops | [notes 04 §2–§3](../notes/04-event-loop-and-scheduling.md#2-the-algorithm-browser-simplified) — solve all 11 puzzles |
| 3 | async/await, sequential vs parallel, combinators | [notes 09 §4–§5](../notes/09-async-javascript.md#4-combinators) |
| 4 | Build: `promisify`, `sleep`, `Promise.all/allSettled/race/any`, a Promise class | [notes 09 §11–§12](../notes/09-async-javascript.md#12-build-a-promise-simplified-interview-level), [notes 11 §4](../notes/11-polyfills-and-utilities.md#4-promise-combinators) |
| 5 | Control flow: timeout, retry, pool, serial queue, dedupe, batching | [notes 09 §6–§10](../notes/09-async-javascript.md#6-cancellation-and-timeouts) |
| 6 | Advanced: cancellation, rate limiting, priority queues, dependency graphs, scheduling | §4 below |
| 7 | Testing async code with fake timers | §5 below |

## 3. Implementation catalog

Implement each **without looking**, then compare.

| # | Implement | Tests your understanding of | Reference |
|---|---|---|---|
| 1 | `sleep(ms, signal)` | Promise construction, abort | [notes 09 §6](../notes/09-async-javascript.md#6-cancellation-and-timeouts) |
| 2 | `promisify(fn)` | Error-first callbacks | [notes 09 §11](../notes/09-async-javascript.md#11-converting-callbacks-to-promises) |
| 3 | `Promise.all` / `allSettled` / `race` / `any` | Ordering, counting, empty input | [notes 11 §4](../notes/11-polyfills-and-utilities.md#4-promise-combinators) |
| 4 | `MyPromise` with `then/catch/finally/resolve/reject` | Microtasks, chaining, thenable adoption | [notes 09 §12](../notes/09-async-javascript.md#12-build-a-promise-simplified-interview-level) |
| 5 | `withTimeout(promise, ms)` | `race`, cleanup | [notes 09 §6](../notes/09-async-javascript.md#6-cancellation-and-timeouts) |
| 6 | `retry(fn, { retries, backoff })` | Loops with await, jitter, what not to retry | [notes 09 §7](../notes/09-async-javascript.md#7-retry-with-exponential-backoff-and-jitter) |
| 7 | `promisePool(tasks, limit)` | Concurrency control | [notes 09 §8](../notes/09-async-javascript.md#8-concurrency-control-a-promise-pool) |
| 8 | Serial queue | Promise chaining as a lock | [notes 09 §9](../notes/09-async-javascript.md#9-serial-queue-run-one-at-a-time-in-order) |
| 9 | In-flight dedupe, DataLoader batching | Shared promises, microtask batching | [notes 09 §10](../notes/09-async-javascript.md#10-deduplication-and-batching) |
| 10 | Generator-based async runner (`co`) | How async/await works | [notes 10 §4](../notes/10-iterators-and-generators.md#4-generators--asyncawait-how-it-historically-worked) |
| 11 | Sequential runner + ordered parallel output | `reduce` chains, early printing | §4.1 |
| 12 | Cancellable task | `AbortController` design | §4.2 |
| 13 | `debounceAsync` | Debounce that returns a promise | §4.3 |
| 14 | `memoizeAsync` with TTL | Caching promises, failure eviction | §4.4 |
| 15 | Rate limiter (N calls per window) | Sliding window, timers | §4.5 |
| 16 | `TaskQueue` with priority, concurrency, pause/resume | Scheduler design | §4.6 |
| 17 | Run tasks with dependencies | DAG, cycle detection, max parallelism | §4.7 |
| 18 | `pollUntil` with backoff and timeout | Polling job status | §4.8 |
| 19 | Macrotask scheduler with `MessageChannel` | Task vs microtask, why React uses it | §4.9 |

## 4. New implementations

### 4.1 Sequential, and parallel-but-printed-in-order

```js
async function runSequential(tasks) {
  const results = [];
  for (const task of tasks) results.push(await task());
  return results;
}

// Classic "without async/await" version
const runSequentialWithReduce = tasks =>
  tasks.reduce(
    (chain, task) => chain.then(results => task().then(result => [...results, result])),
    Promise.resolve([]),
  );

// Start everything now, print in input order as early as possible
async function printInOrder(urls) {
  const pending = urls.map(url => fetch(url).then(res => res.text()));
  pending.forEach(p => p.catch(() => {}));   // avoid "unhandled" while earlier ones are awaited
  for (const p of pending) {
    try {
      console.log(await p);
    } catch (error) {
      console.log('failed:', error.message);
    }
  }
}
```

### 4.2 Cancellation

Wrapping a promise can only make the *caller* stop waiting; real cancellation passes an
`AbortSignal` into the work.

```js
// Weak: the underlying work keeps running
function makeCancelable(promise) {
  let cancel;
  const wrapped = new Promise((resolve, reject) => {
    cancel = () => reject(new DOMException('Cancelled', 'AbortError'));
    promise.then(resolve, reject);
  });
  return { promise: wrapped, cancel };
}

// Strong: the task receives a signal and stops its own work
function startCancellable(task) {
  const controller = new AbortController();
  return {
    promise: task(controller.signal),
    cancel: reason => controller.abort(reason),
  };
}

const search = startCancellable(signal => fetch('/api/search?q=js', { signal }).then(r => r.json()));
search.cancel();
```

### 4.3 Debounce that returns a promise

Every caller in a burst receives the result of the **last** call.

```js
function debounceAsync(fn, wait) {
  let timer;
  let waiting = [];
  return function (...args) {
    clearTimeout(timer);
    return new Promise((resolve, reject) => {
      waiting.push({ resolve, reject });
      timer = setTimeout(async () => {
        const callers = waiting;
        waiting = [];
        try {
          const result = await fn.apply(this, args);
          callers.forEach(c => c.resolve(result));
        } catch (error) {
          callers.forEach(c => c.reject(error));
        }
      }, wait);
    });
  };
}

const validateUsername = debounceAsync(name => fetch(`/api/username/${name}`).then(r => r.json()), 300);
```

### 4.4 Memoize async with TTL (cache the promise, not the value)

Caching the **promise** dedupes concurrent calls automatically.

```js
function memoizeAsync(fn, { ttl = 60_000, key = (...args) => JSON.stringify(args) } = {}) {
  const cache = new Map();                           // key → { promise, expires }
  return function (...args) {
    const k = key(...args);
    const hit = cache.get(k);
    if (hit && hit.expires > Date.now()) return hit.promise;

    const promise = Promise.resolve()
      .then(() => fn.apply(this, args))              // sync throws become rejections
      .catch(error => {
        if (cache.get(k)?.promise === promise) cache.delete(k); // never cache failures
        throw error;
      });
    cache.set(k, { promise, expires: Date.now() + ttl });
    return promise;
  };
}
```

Follow-ups: bound the cache (LRU), invalidate by key prefix, refresh in background
(stale-while-revalidate).

### 4.5 Rate limiter — at most `limit` calls per `interval` ms

```js
function rateLimit(fn, { limit, interval }) {
  const startTimes = [];                             // when recent calls started
  const queue = [];
  let timer = null;

  function schedule() {
    if (timer || queue.length === 0) return;
    const wait = Math.max(0, interval - (Date.now() - startTimes[0]));
    timer = setTimeout(() => {
      timer = null;
      drain();
    }, wait);
  }

  function drain() {
    const now = Date.now();
    while (startTimes.length && now - startTimes[0] >= interval) startTimes.shift();
    while (queue.length && startTimes.length < limit) {
      const { self, args, resolve, reject } = queue.shift();
      startTimes.push(now);
      Promise.resolve().then(() => fn.apply(self, args)).then(resolve, reject);
    }
    schedule();
  }

  return function (...args) {
    return new Promise((resolve, reject) => {
      queue.push({ self: this, args, resolve, reject });
      drain();
    });
  };
}

const limitedFetch = rateLimit(fetch, { limit: 5, interval: 1000 }); // 5 requests per second
```

### 4.6 Task queue: priority + concurrency + pause/resume

```js
class TaskQueue {
  #concurrency;
  #running = 0;
  #paused = false;
  #queue = [];

  constructor(concurrency = 2) {
    this.#concurrency = concurrency;
  }

  add(task, { priority = 0 } = {}) {
    return new Promise((resolve, reject) => {
      this.#queue.push({ task, priority, resolve, reject });
      this.#queue.sort((a, b) => b.priority - a.priority); // stable sort keeps FIFO per priority
      this.#next();
    });
  }

  pause() {
    this.#paused = true;
  }

  resume() {
    this.#paused = false;
    while (this.#next());
  }

  get size() {
    return this.#queue.length;
  }

  #next() {
    if (this.#paused || this.#running >= this.#concurrency || this.#queue.length === 0) return false;
    const { task, resolve, reject } = this.#queue.shift();
    this.#running++;
    Promise.resolve()
      .then(task)
      .then(resolve, reject)
      .finally(() => {
        this.#running--;
        this.#next();
      });
    return true;
  }
}

const uploads = new TaskQueue(3);
uploads.add(() => upload(thumbnail), { priority: 10 });
uploads.add(() => upload(fullImage));
```

For very large queues, replace the sort with a binary heap (O(log n) insert).

### 4.7 Run tasks with dependencies (max parallelism, cycle detection)

```js
// tasks = { config: { deps: [], run }, user: { deps: ['config'], run }, feed: { deps: ['config', 'user'], run } }
async function runWithDependencies(tasks) {
  const results = {};
  const started = new Map();                          // name → promise
  const visiting = new Set();

  function start(name) {
    if (started.has(name)) return started.get(name);
    if (visiting.has(name)) throw new Error(`Dependency cycle at "${name}"`);
    const task = tasks[name];
    if (!task) throw new Error(`Unknown task "${name}"`);

    visiting.add(name);
    const deps = task.deps.map(start);               // synchronous DFS → cycles detected here
    visiting.delete(name);

    const promise = Promise.all(deps).then(async () => {
      results[name] = await task.run(results);
      return results[name];
    });
    started.set(name, promise);
    return promise;
  }

  await Promise.all(Object.keys(tasks).map(start));
  return results;
}
```

Each task starts the moment its own dependencies finish — independent branches run in
parallel. (The same idea powers build tools and module loaders.)

### 4.8 Poll until done, with backoff and an overall timeout

```js
async function pollUntil(check, { interval = 1000, factor = 1.5, maxInterval = 10_000, timeout = 60_000, signal } = {}) {
  const deadline = Date.now() + timeout;
  let wait = interval;
  while (true) {
    const { done, value } = await check({ signal });
    if (done) return value;
    if (Date.now() + wait > deadline) throw new Error('Polling timed out');
    await sleep(wait, signal);                        // abortable sleep from notes 09 §6
    wait = Math.min(wait * factor, maxInterval);
  }
}

const report = await pollUntil(async ({ signal }) => {
  const job = await fetch(`/api/jobs/${id}`, { signal }).then(r => r.json());
  if (job.status === 'failed') throw new Error(job.error);
  return { done: job.status === 'complete', value: job.resultUrl };
});
```

### 4.9 A macrotask scheduler with `MessageChannel` (browser)

```js
const channel = new MessageChannel();
const tasks = [];
channel.port1.onmessage = () => tasks.shift()?.();

function scheduleTask(fn) {
  tasks.push(fn);
  channel.port2.postMessage(null);
}

setTimeout(() => console.log('timeout'));
scheduleTask(() => console.log('message channel task'));
Promise.resolve().then(() => console.log('microtask'));
// microtask first; the MessageChannel task usually beats the timer because it isn't clamped
```

Explain why schedulers prefer this over `setTimeout(0)` (no clamping) and over microtasks
(microtasks would never let the browser render).

## 5. Testing async code deterministically

### Record the order of events

```js
const log = [];
setTimeout(() => log.push('task'));
queueMicrotask(() => log.push('micro'));
log.push('sync');
await new Promise(r => setTimeout(r, 10));
console.assert(log.join() === 'sync,micro,task', log);
```

### Fake timers with Node's built-in test runner

```js
const { test, mock } = require('node:test');
const assert = require('node:assert/strict');

test('debounceAsync gives every caller the last result and calls once', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const fn = mock.fn(async x => x * 2);
    const debounced = debounceAsync(fn, 100);
    const first = debounced(1);
    const second = debounced(2);
    mock.timers.tick(100);                         // fires the pending timer synchronously
    assert.deepEqual(await Promise.all([first, second]), [4, 4]);
    assert.equal(fn.mock.callCount(), 1);
  } finally {
    mock.timers.reset();
  }
});
```

Run with `node --test your-file.test.cjs`. In Vitest/Jest use `vi.useFakeTimers()` /
`jest.useFakeTimers()` and `await vi.advanceTimersByTimeAsync(ms)`.

### What to test for every utility

| Utility | Must-have tests |
|---|---|
| `Promise.all` | Order preserved; first rejection wins; empty input; non-promise values |
| `MyPromise` | Executor sync; `then` async; chaining; throw → reject; thenable adoption; settle once |
| retry | Succeeds on Nth attempt; stops at max; doesn't retry non-retryable; abort stops waiting |
| pool | Never exceeds limit; results in input order; empty input |
| debounce/throttle | Call counts and arguments at exact timer boundaries |
| queue/scheduler | Priority order; concurrency; pause/resume; failure doesn't block others |

## 6. Practice set (graded)

1. Predict all 11 puzzles in [notes 04 §3](../notes/04-event-loop-and-scheduling.md#3-output-puzzles-cover-the-answers-then-check) with reasons.
2. Convert a 3-level callback pyramid to promises, then to async/await.
3. `sleep`, `promisify`, `withTimeout` — 10 minutes total.
4. `Promise.all` and `Promise.any` — handle empty input and order.
5. `MyPromise` — then test it against the native `Promise` with the same snippets.
6. `retry` with exponential backoff + jitter + abort.
7. `promisePool` — prove with logs that at most `limit` run at once.
8. `debounceAsync` and `memoizeAsync` with fake-timer tests.
9. `TaskQueue` with priorities and pause/resume.
10. `runWithDependencies` with a cycle test.
11. "Fetch 20 URLs, 4 at a time, retry failures twice, cancel everything on button click" — compose your own utilities.
12. Explain `async`/`await` by writing the generator runner.

## 7. Common mistakes that lose points

- Calling `.then` callbacks synchronously in a custom Promise (must be microtasks).
- Letting `resolve` be called twice, or resolving a promise with itself.
- Forgetting that `Promise.all([])` resolves immediately and `Promise.race([])` never settles.
- `async` callbacks inside `forEach`.
- `withTimeout` that never clears its timer, or claims to cancel the underlying work.
- Retrying non-idempotent requests or 4xx errors; no jitter.
- Pools that lose results order or exceed the limit when tasks fail.
- Caching rejected promises forever.
- No cleanup story (timers, listeners, `AbortController`).

## 8. Exit gate — move to stage 4 when all are true

- [ ] 11/11 event loop puzzles with correct reasoning (including the click vs `click()` one).
- [ ] `MyPromise` written from memory in under 25 minutes and passing your tests.
- [ ] Catalog items 1–9 implemented from memory; 11–19: at least 6 implemented.
- [ ] Practice task 11 (compose utilities) done end-to-end with cancellation.
- [ ] One utility fully tested with fake timers.
- [ ] I can explain why React's scheduler uses `MessageChannel`.

Previous: [Stage 2](stage-2-js-trivia-and-polyfills.md) · Next: [Stage 4 — Coding questions](stage-4-coding-questions.md)
