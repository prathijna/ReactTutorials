# JavaScript — Question Bank (with answers)

> Cover the answer. Say it out loud. Then check.

## 1. Event loop

**Q: Explain the event loop.**
In a browser, JavaScript runs one job at a time on a thread's call stack.
After a task (often called a macrotask), a microtask checkpoint drains queued
promise reactions, `queueMicrotask` callbacks and mutation-observer callbacks,
including newly queued microtasks. The browser may then update rendering before
selecting another task; it does not paint after every task. There are multiple
task sources, not one universal FIFO queue. Workers have separate execution.

An endless microtask chain can starve tasks and rendering. Timers yield between
callbacks, but a long callback still blocks. Node has event-loop phases and a
separate `process.nextTick` queue; do not transfer browser ordering claims to
Node's timers, I/O, `setImmediate` or ESM/CJS startup without stating context.

**Q: Predict the output.**

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
queueMicrotask(() => console.log('D'));
(async () => { console.log('E'); await null; console.log('F'); })();
console.log('G');
```

`A, E, G, C, D, F, B`
(`await null` suspends and schedules the continuation as a microtask, queued
after `C`/`D` which were registered earlier.)

**Q: `setTimeout(fn, 0)` vs `requestAnimationFrame(fn)`?**
`rAF` schedules a callback before a future repaint opportunity, usually at the
display's refresh rate (not always 60 Hz), and is generally paused in hidden
tabs. A zero-delay timer means eligible later, not immediate; deeply nested
browser timers have a minimum 4 ms delay and background throttling can add more.
Use `rAF` for visual updates; layout reads can still force synchronous layout.

---

## 2. Closures & `this`

**Q: What is a closure?**
A function plus the lexical environment it was created in. The inner function
keeps a live reference to outer variables — not a copy — so they survive after
the outer function returns.

**Q: Classic loop bug.**

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3,3,3
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 0,1,2
```
`var` is function-scoped — one binding. `let` creates a fresh binding per
iteration.

**Q: `this` binding precedence (highest first).**
1. `new` → the new object
2. explicit `call` / `apply` / `bind`
3. method call `obj.fn()` → `obj`
4. default → `undefined` in strict mode / `globalThis` otherwise

Arrow functions have **no own `this`** — they capture it lexically and cannot be
rebound or used as constructors. `new` on a bound constructor ignores the bound
`this` (but keeps bound arguments). `call`/`apply` cannot change an already bound
function's `this`; `bind` returns a function rather than invoking it.

**Q: Memory leak sources in JS?**
Detached DOM nodes still referenced; event listeners never removed; timers/
intervals not cleared; closures retaining unneeded objects; unbounded caches;
subscriptions without teardown. These leak when a live root retains otherwise
unneeded data, not merely because a listener or closure exists. Use explicit
cleanup and bounded caches; `WeakMap` suits object-keyed metadata, while
`WeakRef` is not a deterministic cleanup strategy.

---

## 3. Prototypes & objects

**Q: How does property lookup work?**
The engine checks own properties, then follows `[[Prototype]]` links until it
finds the property or reaches `null`. Ordinary objects usually inherit through
`Object.prototype`, but `Object.create(null)` does not. Use
`Object.getPrototypeOf`, not the legacy `__proto__` accessor. A constructor's
`.prototype` is normally the prototype of instances, not the constructor's own
`[[Prototype]]`. Classes use prototypes but also add strict-mode semantics,
constructor restrictions and private fields.

**Follow-up: own vs inherited?** `Object.hasOwn(obj, key)` checks only own
properties; `key in obj` includes inherited ones. Enumeration APIs differ:
`Object.keys` returns own enumerable string keys; `for...in` also sees inherited
enumerable string keys.

**Q: `Object.freeze` vs deep immutability?**
`freeze` is shallow — nested objects are still mutable. Deep freeze requires
cycle-aware recursion and care with built-ins (`freeze(new Map())` does not
block `set`). Immer creates immutable updates with structural sharing; unchanged
branches retain their references. `const` prevents rebinding, not mutation.

**Q: `==` vs `===`?**
`===` no coercion. `==` coerces: `null == undefined` is `true`, but
`null == 0` is `false`. `NaN !== NaN` — use `Object.is` or `Number.isNaN`.
Prefer `===`; `x == null` is an intentional null/undefined check. `Object.is`
also distinguishes `+0` and `-0`; object equality compares identity, not fields.

**Q: Shallow vs deep clone?**
Shallow: `{...obj}`, `Object.assign`, `slice`. Deep: `structuredClone(obj)`
(native, handles `Date`/`Map`/`Set`/circular, **not** functions/DOM nodes), or a
manual recursive clone. `JSON.parse(JSON.stringify())` loses `undefined`,
functions, `Date` becomes string, and throws on cycles and ordinary BigInts.
`structuredClone` is not a custom-class/prototype-preserving copy. Neither
deep-cloning the whole Redux state nor serializing it is needed for each update.

---

## 4. Async

**Q: Promise combinators.**

| Method | Fulfils when | Rejects when |
|---|---|---|
| `all` | all fulfil | first rejection (fail fast) |
| `allSettled` | all settle → ordered status/value/reason records | not for an input promise rejection |
| `race` | first settlement is fulfilment | first settlement is rejection |
| `any` | first fulfils | all reject → `AggregateError` |

`all` and `allSettled` preserve input order, not completion order. Empty input:
`all([])` / `allSettled([])` fulfil with `[]`, `any([])` rejects, `race([])` stays
pending. Invalid input or a throwing iterator can reject even `allSettled`.
None cancels losing/pending operations; handlers still run asynchronously.

**Q: Sequential vs parallel await.**

```js
// If each operation takes about 1s: about 3s sequentially.
const a = await f1(); const b = await f2(); const c = await f3();
// Alternative for independent operations: about 1s concurrently.
const [a, b, c] = await Promise.all([f1(), f2(), f3()]);
```
These are alternatives, not one runnable scope. Promises do not make CPU-bound
JavaScript parallel; large request batches may need a concurrency limit.

**Q: How do you cancel a fetch?**

```js
const ctrl = new AbortController();
fetch(url, { signal: ctrl.signal }).catch(e => {
  if (e.name === 'AbortError') return; // expected
  throw e;
});
ctrl.abort();
```
In React, abort in cleanup and guard obsolete results (ignore flag/request id)
when needed: an already completed response or later processing may still run.
Handle the returned promise; abort does not undo server-side work.

**Follow-up: does fetch reject on HTTP 404/500?** No: check `response.ok` and
throw/handle an HTTP error. Network and abort failures reject; parsing can fail.

**Q: Error handling in async code?**
`try/catch` around `await`; `.catch()` on promise chains. Unhandled rejections
in `forEach(async ...)` are not caught by an outer synchronous `try/catch`:
`forEach` ignores returned promises. They may be reported or terminate a Node
process depending on runtime policy. Use `for...of` with `await` or await
`Promise.all(items.map(...))` and handle failures.

**Q: Debounce vs throttle.**
Debounce: run **after** N ms of silence — search input, resize-end, autosave.
Throttle: run **at most once** per N ms — scroll, mousemove, infinite scroll.

---

## 5. Modules & bundling

**Q: ESM vs CommonJS.**
ESM has static import/export structure, live imported bindings and dynamic
`import()`; static analysis helps tree-shaking. Imported bindings cannot be
reassigned by the importer, though exported objects can still be mutable.
CJS `require()` is normally synchronous and returns the cached `module.exports`
value, often a shared object, **not a deep copy**. Destructuring a primitive
captures that value; later property mutations are visible through the shared
object, while replacing `module.exports` does not update earlier references.
ESM top-level `this` is `undefined`; Node CJS top-level `this` is initially
`module.exports`, not `globalThis`.

`"sideEffects": false` tells a bundler unused modules can be removed. Set it only
when true; preserve CSS imports, polyfills and registration modules as needed.

**Q: How does code splitting work?**
`import()` returns a promise and can mark a bundler split point; exact chunks
depend on bundler configuration. In React, use `React.lazy` + `Suspense`.
Split at routes first, then at heavy components (charts, editors, grids).

---

## 6. Rapid fire

- **`null` vs `undefined`** — both express absence; `undefined` occurs for missing properties/returns and may be assigned explicitly. `null` commonly means deliberate absence.
- **Hoisting** — `var` starts as `undefined`; function declarations are initialized with the function. `let`/`const`/class bindings cannot be accessed in their temporal dead zone, including through `typeof`. Function expressions follow their variable's rules.
- **Event bubbling vs capturing** — capture goes toward the target, then the target phase, then bubbling for events that bubble. `stopPropagation` stops further propagation, not same-node listeners (`stopImmediatePropagation` does). `preventDefault` cancels a cancelable default action, not propagation; passive listeners cannot cancel it.
- **Event delegation** — listen on a container; check `event.target instanceof Element` before `closest`, then check container membership. `target` is the originating/retargeted node; `currentTarget` is the listener's node.
- **`map` vs `forEach`** — `map` returns a new array, `forEach` returns `undefined`; never `map` for side effects.
- **Generators** — `function*` + `yield`; lazily produces values, bidirectional via `gen.next(value)`; foundation of redux-saga.
- **`Map` vs object** — `Map` has any key type, insertion-order iteration and `.size`; objects have string/symbol keys with defined enumeration rules. Choose by use case; performance depends on workload/engine.
- **`WeakMap`** — keys weakly held, garbage collectable; good for caches keyed by DOM node/object.
- **Optional chaining / nullish coalescing** — `a?.b?.()`, `x ?? fallback` (only `null`/`undefined`, unlike `||`).
- **Tagged templates** — used by styled-components, `gql`.
- **`structuredClone`** — native deep clone, handles cycles.

## 7. Commonly tested basics

**Q: Scope and shadowing?** `var` is function-scoped; `let`/`const` are
block-scoped. An inner binding shadows the outer one throughout its scope,
including its TDZ. Scope is lexical, not determined by who calls a function.

**Q: Is JavaScript pass-by-reference?** Arguments are passed by value. For an
object that value is a reference: mutating the object is visible to the caller,
but assigning the parameter to a new object does not reassign the caller's binding.

**Q: `map`, `filter`, `reduce`, `find` and `sort`?** `map` transforms, `filter`
selects, `reduce` accumulates (provide an initial value for possibly empty input),
`find` returns the first match or `undefined`. `sort` mutates and defaults to
string ordering; use `(a, b) => a - b` for numbers and copy first or use `toSorted`
where supported. Copying the array does not clone its elements.

**Q: Promise executor vs reaction?** The executor passed to `new Promise` runs
synchronously; `.then`/`.catch` run as microtasks. An `async` function returns a
promise; its synchronous prefix runs immediately and an uncaught throw rejects it.
