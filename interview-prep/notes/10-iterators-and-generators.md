# 10 — Iterators and generators

"Not asked much, but good to know" — and it explains how `for...of`, spread,
destructuring, `async`/`await` history and streaming work.

## 1. The iteration protocols

- **Iterable**: an object with a `[Symbol.iterator]()` method that returns an iterator.
- **Iterator**: an object with `next()` returning `{ value, done }`.

```js
const arr = ['a', 'b'];
const it = arr[Symbol.iterator]();
it.next(); // { value: 'a', done: false }
it.next(); // { value: 'b', done: false }
it.next(); // { value: undefined, done: true }
```

Built-in iterables: `Array`, `String`, `Map`, `Set`, `arguments`, `NodeList`,
typed arrays, generator objects. **Plain objects are not iterable** (use
`Object.entries`).

Everything that consumes iterables:

| Consumer | Example |
|---|---|
| `for...of` | `for (const x of iterable)` |
| Spread | `[...iterable]`, `fn(...iterable)` |
| Array destructuring | `const [first, second] = iterable` |
| `Array.from` | `Array.from(iterable, mapFn)` |
| Constructors | `new Map(iterable)`, `new Set(iterable)` |
| Promise combinators | `Promise.all(iterable)` |
| `yield*` | Delegate to another iterable |

## 2. A custom iterable

```js
class Range {
  constructor(start, end, step = 1) {
    Object.assign(this, { start, end, step });
  }

  [Symbol.iterator]() {
    let current = this.start;
    const { end, step } = this;
    return {
      next: () => {
        if (current > end) return { value: undefined, done: true };
        const value = current;
        current += step;
        return { value, done: false };
      },
      [Symbol.iterator]() { return this; },   // iterators are usually iterable too
    };
  }
}

[...new Range(1, 10, 3)]; // [1, 4, 7, 10]
for (const n of new Range(1, 3)) console.log(n); // 1 2 3
```

An optional `return()` method on the iterator is called when a loop exits early
(`break`, `throw`) — use it to release resources.

## 3. Generators

A generator function (`function*`) returns a **generator object** that is both an
iterator and an iterable. Execution **pauses at each `yield`** and resumes on `next()`.

```js
function* idGenerator(prefix) {
  let id = 1;
  while (true) {
    yield `${prefix}-${id++}`;   // infinite but lazy — computes only on demand
  }
}

const ids = idGenerator('order');
ids.next().value; // "order-1"
ids.next().value; // "order-2"
```

The same `Range` with a generator — much shorter:

```js
class Range {
  constructor(start, end, step = 1) { Object.assign(this, { start, end, step }); }
  *[Symbol.iterator]() {
    for (let n = this.start; n <= this.end; n += this.step) yield n;
  }
}
```

### Two-way communication

```js
function* conversation() {
  const name = yield 'What is your name?';   // receives the value passed to next()
  const city = yield `Hi ${name}, where do you live?`;
  return `${name} from ${city}`;
}

const chat = conversation();
chat.next().value;         // "What is your name?"   (first next() starts the function)
chat.next('Asha').value;   // "Hi Asha, where do you live?"
chat.next('Pune');         // { value: "Asha from Pune", done: true }
```

| Method | Effect |
|---|---|
| `gen.next(value)` | Resume; `value` becomes the result of the paused `yield` |
| `gen.return(value)` | Finish early (runs `finally` blocks) |
| `gen.throw(error)` | Throw at the paused `yield` (catchable inside) |

Note: `for...of` ignores the `return` value of a generator (only `yield`ed values).

### `yield*` and tree traversal

```js
function* walk(node) {
  yield node.name;
  for (const child of node.children ?? []) {
    yield* walk(child);    // delegate to the recursive generator
  }
}

const tree = { name: 'root', children: [{ name: 'a', children: [{ name: 'a1' }] }, { name: 'b' }] };
[...walk(tree)]; // ['root', 'a', 'a1', 'b']
```

### Lazy pipelines

```js
function* map(iterable, fn) { for (const x of iterable) yield fn(x); }
function* filter(iterable, fn) { for (const x of iterable) if (fn(x)) yield x; }
function* take(iterable, n) {
  if (n <= 0) return;
  for (const x of iterable) {
    yield x;
    if (--n <= 0) return;
  }
}
function* naturals() { let n = 1; while (true) yield n++; }

// first 3 even squares — works on an infinite source because nothing is computed early
[...take(filter(map(naturals(), n => n * n), n => n % 2 === 0), 3)]; // [4, 16, 36]
```

Newer engines also provide **iterator helpers** (ES2025) on iterators directly:
`naturals().map(n => n * n).filter(isEven).take(3).toArray()`. Feature-detect before
relying on them in older browsers.

## 4. Generators → async/await (how it historically worked)

Before `async`/`await`, libraries like `co` ran generators that yielded promises.
`async`/`await` is essentially this pattern built into the language.

```js
function run(generatorFn) {
  return new Promise((resolve, reject) => {
    const gen = generatorFn();
    function step(method, arg) {
      let result;
      try {
        result = gen[method](arg);
      } catch (error) {
        return reject(error);
      }
      if (result.done) return resolve(result.value);
      Promise.resolve(result.value).then(
        value => step('next', value),
        error => step('throw', error),
      );
    }
    step('next');
  });
}

run(function* () {
  const user = yield fetch('/api/user').then(r => r.json());   // like await
  return user.name;
}).then(console.log);
```

Redux-Saga uses generators for side-effect orchestration in the same spirit.

## 5. Async iterators and `for await...of`

An **async iterable** has `[Symbol.asyncIterator]()` whose `next()` returns a
promise of `{ value, done }`. Async generators (`async function*`) create them.

### Paginated API as a stream

```js
async function* fetchAllPages(url, signal) {
  let next = url;
  while (next) {
    const res = await fetch(next, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { items, nextPage } = await res.json();
    yield* items;            // yield items one by one
    next = nextPage;         // null when finished
  }
}

for await (const order of fetchAllPages('/api/orders?page=1')) {
  if (order.total > 10_000) {
    console.log('found big order', order.id);
    break;                   // stops fetching further pages
  }
}
```

### Reading a streamed response (e.g. AI token streaming)

```js
async function* readText(response) {
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

const res = await fetch('/api/chat', { method: 'POST', body: JSON.stringify({ prompt }) });
for await (const chunk of readText(res)) output.textContent += chunk;
```

(`ReadableStream` is itself async-iterable in some engines; the reader loop above works
everywhere.)

## 6. When to use what

| Need | Tool |
|---|---|
| Make a class work with `for...of`/spread | `*[Symbol.iterator]()` |
| Lazy or infinite sequence | Generator |
| Walk a tree/graph lazily | Recursive generator with `yield*` |
| Consume paginated or streaming data | Async generator + `for await` |
| Plain data transformations | Array methods are usually clearer |

## 7. Interview checks

1. Iterable vs iterator? What does `next()` return?
2. Why can't you `for...of` a plain object? How do you make it iterable?
3. What happens on `gen.next(value)`? Why is the first value passed to `next()` ignored?
4. Write a generator that yields an infinite ID sequence and take the first 5.
5. How are generators related to async/await?
6. Write an async generator that pages through an API.
7. What does `break` inside `for...of` do to a generator?

Previous: [09 — Asynchronous JavaScript](09-async-javascript.md) · Next: [11 — Polyfills and utilities](11-polyfills-and-utilities.md)
