# 09 — Asynchronous JavaScript: callbacks, promises, async/await

## 1. Why asynchronous?

The main thread is single. If `fetch` blocked until the response arrived, the page
would freeze. Instead, the host does the waiting and later queues your callback
([page 04](04-event-loop-and-scheduling.md)). Three generations of APIs express "do
this later": **callbacks → promises → async/await**.

## 2. Callbacks

```js
// Node-style "error-first" callback
readFile('a.txt', (err, data) => {
  if (err) return handle(err);
  console.log(data);
});
```

Problems:

1. **Callback hell** — nested pyramids for sequential steps; error handling repeated
   at each level.
2. **Inversion of control** — you hand your continuation to someone else's code. It
   might call it twice, never, synchronously sometimes and asynchronously other times.
3. No standard way to compose (run in parallel, race, retry).

```js
getUser(id, (err, user) => {
  if (err) return fail(err);
  getOrders(user, (err, orders) => {
    if (err) return fail(err);
    getInvoice(orders[0], (err, invoice) => {
      if (err) return fail(err);
      render(invoice);
    });
  });
});
```

## 3. Promises

A **promise** is an object representing a future result. States:

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> fulfilled: resolve(value)
  pending --> rejected: reject(reason) or throw
  fulfilled --> [*]
  rejected --> [*]
```

- Once **settled** (fulfilled or rejected), the state never changes.
- The **executor runs synchronously**; only `.then` callbacks are async (microtasks).
- Handlers attached after settlement still run (asynchronously).

```js
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const loadImage = src =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
```

### Chaining rules — `.then` always returns a **new** promise

| The handler… | The next promise… |
|---|---|
| returns a value | fulfills with that value |
| returns nothing | fulfills with `undefined` |
| returns a promise/thenable | adopts its eventual state |
| throws | rejects with the thrown error |

```js
getUser(id)
  .then(user => getOrders(user))       // return the promise → flat chain
  .then(orders => getInvoice(orders[0]))
  .then(render)
  .catch(fail)                         // one place catches any step's error
  .finally(hideSpinner);               // runs either way, passes the result through
```

### `then(success, failure)` vs `then(success).catch(failure)`

```js
p.then(onSuccess, onError);        // onError does NOT see errors thrown inside onSuccess
p.then(onSuccess).catch(onError);  // catches rejection of p AND errors in onSuccess
```

After a `.catch` handles an error, the chain **continues as fulfilled** (with what the
catch returned) unless the catch rethrows.

### `finally`

- Receives no argument; doesn't change the result (value/reason passes through).
- If `finally` throws or returns a rejected promise, that rejection replaces the result.

## 4. Combinators

| Method | Fulfills when | Rejects when | Result |
|---|---|---|---|
| `Promise.all(ps)` | **All** fulfill | **First** rejection (fail-fast) | Values in **input order** |
| `Promise.allSettled(ps)` | All settle | Never | `[{status:'fulfilled', value} \| {status:'rejected', reason}]` |
| `Promise.race(ps)` | First to settle fulfills | First to settle rejects | That value/reason |
| `Promise.any(ps)` | **First fulfillment** | All reject | Value, or `AggregateError` |

```js
// Dashboard: load independent widgets; show what succeeded
const results = await Promise.allSettled([getProfile(), getOrders(), getOffers()]);
const [profile, orders, offers] = results.map(r => (r.status === 'fulfilled' ? r.value : null));

// Fastest mirror wins
const data = await Promise.any([fetchFrom(cdnA), fetchFrom(cdnB)]);
```

`Promise.all` fail-fast does **not cancel** the other operations — they keep running;
their results are just ignored. Use `AbortController` to cancel.

## 5. async / await

`async`/`await` is syntax over promises:

- An `async` function **always returns a promise**. `return x` fulfills it; `throw`
  rejects it.
- `await p` pauses **this function only** (not the thread) until `p` settles, then
  resumes in a microtask. The caller continues immediately.

```js
async function loadInvoice(id) {
  try {
    const user = await getUser(id);
    const orders = await getOrders(user);
    return await getInvoice(orders[0]);   // `return await` inside try so errors are caught here
  } catch (error) {
    reportError(error);
    throw error;                          // rethrow unless you can genuinely recover
  } finally {
    hideSpinner();
  }
}
```

### Sequential vs parallel

```js
// Sequential — 2 s total if each takes 1 s. Use only when B depends on A.
const user = await getUser();
const settings = await getSettings();

// Parallel — ~1 s total
const [user2, settings2] = await Promise.all([getUser(), getSettings()]);

// Start early, await later
const userPromise = getUser();
const settingsPromise = getSettings();
const user3 = await userPromise;
const settings3 = await settingsPromise;
// careful: if settingsPromise rejects before you await it, it may be reported as unhandled
```

Top-level `await` works in ES modules (it delays modules that import this one).

### Common mistakes

| Mistake | Result | Fix |
|---|---|---|
| `items.forEach(async x => await save(x))` | Doesn't wait; errors unhandled | `for...of` + `await`, or `Promise.all(items.map(save))` |
| Forgetting `await` | Gets a Promise, not the value; errors escape `try` | Lint rule `no-floating-promises` (TypeScript ESLint) |
| `await` in a loop for independent work | Needlessly slow | `Promise.all` or a pool |
| Swallowing errors in `catch` | Silent failures | Log/report and rethrow or show UI state |
| Not checking `response.ok` | 404/500 treated as success | `if (!res.ok) throw new HttpError(res.status)` |
| No cancellation in React effects | Stale responses overwrite new state | `AbortController` + cleanup |

## 6. Cancellation and timeouts

```js
const controller = new AbortController();

fetch('/api/search?q=js', { signal: controller.signal })
  .then(r => r.json())
  .catch(err => {
    if (err.name === 'AbortError') return;   // expected — not a real failure
    throw err;
  });

controller.abort();  // cancels the request

// Built-in timeout (rejects with a "TimeoutError" DOMException)
await fetch(url, { signal: AbortSignal.timeout(5000) });

// User cancel OR timeout, whichever first
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
```

Generic timeout for any promise (doesn't cancel the underlying work):

```js
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
```

Your own APIs can accept a signal too:

```js
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const id = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      reject(signal.reason);
    }, { once: true });
  });
}
```

## 7. Retry with exponential backoff and jitter

```js
const isRetryable = err =>
  err.name !== 'AbortError' && (err.status === undefined || err.status === 429 || err.status >= 500);

async function retry(fn, { retries = 3, baseMs = 300, signal } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn({ attempt, signal });
    } catch (error) {
      if (attempt >= retries || signal?.aborted || !isRetryable(error)) throw error;
      const delay = baseMs * 2 ** attempt * (0.5 + Math.random()); // 300, 600, 1200… ± jitter
      await sleep(delay, signal);
    }
  }
}
```

- Retry only **idempotent** operations or ones protected by an idempotency key.
- Don't retry 4xx (except 429) — the request itself is wrong.
- **Jitter** stops thousands of clients retrying in lockstep (thundering herd).

## 8. Concurrency control: a promise pool

Run many async tasks with at most `limit` in flight (e.g., uploading 100 files, 4 at a time).

```js
async function promisePool(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;

  async function worker() {
    while (next < tasks.length) {
      const index = next++;            // safe: JS is single-threaded between awaits
      results[index] = await tasks[index]();
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, worker);
  await Promise.all(workers);
  return results;                      // input order, like Promise.all
}

await promisePool(files.map(file => () => upload(file)), 4);
```

This version rejects on the first failure (other workers keep running). For "collect
all outcomes", store `{ status, value | reason }` per task instead.

## 9. Serial queue (run one at a time, in order)

Useful for saves that must not overlap or race.

```js
function createSerialQueue() {
  let tail = Promise.resolve();
  return task => {
    const run = tail.then(() => task());
    tail = run.catch(() => {});        // a failed task must not block later ones
    return run;
  };
}

const enqueue = createSerialQueue();
enqueue(() => save(draft1));
enqueue(() => save(draft2));           // starts only after draft1 settles
```

## 10. Deduplication and batching

### Deduplicate in-flight requests

```js
const inFlight = new Map();

function getJsonOnce(url) {
  if (!inFlight.has(url)) {
    const request = fetch(url)
      .then(res => res.json())
      .finally(() => inFlight.delete(url));
    inFlight.set(url, request);
  }
  return inFlight.get(url);            // 10 components asking → 1 request
}
```

### Batch many calls into one request (DataLoader pattern)

Calls made in the same tick are collected and sent together.

```js
function createLoader(batchFn) {
  let queue = [];
  return function load(key) {
    return new Promise((resolve, reject) => {
      queue.push({ key, resolve, reject });
      if (queue.length > 1) return;    // a flush is already scheduled
      queueMicrotask(async () => {
        const batch = queue;
        queue = [];
        try {
          const values = await batchFn(batch.map(item => item.key)); // must return same order
          batch.forEach((item, i) => item.resolve(values[i]));
        } catch (error) {
          batch.forEach(item => item.reject(error));
        }
      });
    });
  };
}

const loadUser = createLoader(ids =>
  fetch(`/api/users?ids=${ids.join(',')}`).then(res => res.json()),
);
const [a, b, c] = await Promise.all([loadUser(1), loadUser(2), loadUser(3)]); // one HTTP call
```

## 11. Converting callbacks to promises

```js
const promisify = fn => (...args) =>
  new Promise((resolve, reject) => {
    fn(...args, (err, result) => (err ? reject(err) : resolve(result)));
  });

// Deferred pattern, now built in (ES2024)
const { promise, resolve, reject } = Promise.withResolvers();
button.addEventListener('click', resolve, { once: true });
await promise;
```

## 12. Build a promise (simplified, interview level)

Key points to show: three states, settle once, handlers queued while pending, `then`
returns a new promise, callbacks run as **microtasks**, thenables are adopted.

```js
class MyPromise {
  #state = 'pending';
  #value;
  #reactions = [];

  constructor(executor) {
    const { resolve, reject } = this.#resolvers();
    try {
      executor(resolve, reject);
    } catch (error) {
      reject(error);
    }
  }

  #resolvers() {
    let called = false;                          // resolve/reject only count once
    return {
      resolve: value => { if (!called) { called = true; this.#resolveWith(value); } },
      reject: reason => { if (!called) { called = true; this.#settle('rejected', reason); } },
    };
  }

  #resolveWith(value) {
    if (value === this) return this.#settle('rejected', new TypeError('Chaining cycle'));
    if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
      let then;
      try { then = value.then; } catch (error) { return this.#settle('rejected', error); }
      if (typeof then === 'function') {          // adopt the thenable's state
        const { resolve, reject } = this.#resolvers();
        queueMicrotask(() => {
          try { then.call(value, resolve, reject); } catch (error) { reject(error); }
        });
        return;
      }
    }
    this.#settle('fulfilled', value);
  }

  #settle(state, value) {
    if (this.#state !== 'pending') return;
    this.#state = state;
    this.#value = value;
    this.#reactions.forEach(reaction => this.#run(reaction));
    this.#reactions = [];
  }

  #run({ onFulfilled, onRejected, resolve, reject }) {
    queueMicrotask(() => {
      const handler = this.#state === 'fulfilled' ? onFulfilled : onRejected;
      if (typeof handler !== 'function') {       // pass value/reason through
        return this.#state === 'fulfilled' ? resolve(this.#value) : reject(this.#value);
      }
      try {
        resolve(handler(this.#value));
      } catch (error) {
        reject(error);
      }
    });
  }

  then(onFulfilled, onRejected) {
    return new MyPromise((resolve, reject) => {
      const reaction = { onFulfilled, onRejected, resolve, reject };
      if (this.#state === 'pending') this.#reactions.push(reaction);
      else this.#run(reaction);
    });
  }

  catch(onRejected) {
    return this.then(undefined, onRejected);
  }

  finally(onFinally) {
    return this.then(
      value => MyPromise.resolve(onFinally()).then(() => value),
      reason => MyPromise.resolve(onFinally()).then(() => { throw reason; }),
    );
  }

  static resolve(value) {
    return value instanceof MyPromise ? value : new MyPromise(resolve => resolve(value));
  }

  static reject(reason) {
    return new MyPromise((_, reject) => reject(reason));
  }
}
```

`Promise.all`/`race`/`allSettled`/`any` implementations: [page 11](11-polyfills-and-utilities.md).

## 13. Unhandled rejections

```js
window.addEventListener('unhandledrejection', event => {
  reportToMonitoring(event.reason);   // Sentry etc.
});
```

In Node (v15+), an unhandled rejection crashes the process by default. In both
environments, every promise chain should end in a handler or be awaited inside `try`.

## 14. Interview checks

1. What problems do promises solve compared to callbacks?
2. Is the promise executor sync or async? Are `.then` callbacks?
3. What does `.then` return? What happens when a handler throws or returns a promise?
4. `then(a, b)` vs `then(a).catch(b)`?
5. `all` vs `allSettled` vs `race` vs `any` — pick one for a dashboard, a timeout, a mirror.
6. Write sequential and parallel versions of three awaits.
7. Why doesn't `forEach` work with `await`?
8. How do you cancel a fetch? Add a timeout?
9. Implement a promise pool with a concurrency limit.
10. Implement retry with exponential backoff. What should not be retried?
11. What is the DataLoader batching pattern?
12. Implement a basic promise.

Previous: [08 — Prototypes, classes and OOP](08-prototypes-classes-and-oop.md) · Next: [10 — Iterators and generators](10-iterators-and-generators.md)
