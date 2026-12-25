# 03 — How JavaScript runs: engine, memory, execution context, scope

## 1. What JavaScript is

JavaScript is a **high-level, single-threaded (one call stack per agent), JIT-compiled,
dynamically typed, prototype-based, garbage-collected, multi-paradigm** language.
It is standardized as **ECMAScript** by TC39, with a new edition every year.

The language spec defines **no I/O** — no timers, network, DOM or files. Those come
from the **host environment**:

```mermaid
flowchart LR
  subgraph Runtime[Runtime: browser or Node]
    subgraph Engine[JS engine e.g. V8]
      Heap[Heap<br/>objects]
      Stack[Call stack<br/>execution contexts]
      Compiler[Parser + interpreter + JIT]
    end
    APIs[Host APIs<br/>DOM, fetch, timers, storage / fs, net]
    Loop[Event loop + task and microtask queues]
  end
  Stack -- calls --> APIs
  APIs -- callbacks --> Loop
  Loop -- pushes callback when stack empty --> Stack
```

- `setTimeout`, `fetch`, `document`, `localStorage` → **browser** APIs.
- `fs`, `process`, `Buffer` → **Node** APIs.
- `Array`, `Promise`, `Map`, `JSON`, `Math` → the **language** itself.

## 2. The engine pipeline (V8)

```mermaid
flowchart LR
  SRC[Source code] --> SC[Scanner<br/>tokens] --> P[Parser<br/>AST]
  P --> I[Ignition<br/>bytecode interpreter]
  I -- warm code --> SP[Sparkplug<br/>baseline compiler]
  SP -- hot code + type feedback --> M[Maglev<br/>mid-tier optimizer]
  M -- very hot --> TF[TurboFan<br/>optimizing compiler]
  TF -- assumption broken: deopt --> I
```

1. **Parsing** — source → tokens → **AST**. V8 parses lazily: inner functions are only
   pre-parsed (syntax-checked) until they are called.
2. **Ignition** generates and runs **bytecode** and records **type feedback** (which
   shapes and types each operation actually saw).
3. Frequently run code is compiled to machine code by progressively more optimizing
   tiers: **Sparkplug** → **Maglev** → **TurboFan**.
4. Optimizing compilers **speculate** ("`add` always receives small integers"). If a
   speculation breaks, the engine **deoptimizes** back to bytecode.

Why it matters: hot code that always sees the **same types and object shapes** stays fast.

## 3. Hidden classes (shapes) and inline caches

Engines don't store objects as hash maps when they can avoid it. Objects created with
the same properties **in the same order** share a hidden class (V8 calls it a *Map*,
other engines *Shape*). Property reads at a call site are cached (**inline cache**).

```js
function Point(x, y) {
  this.x = x;      // all Points get the same shape: {x, y}
  this.y = y;
}

const a = { x: 1, y: 2 };
const b = { y: 2, x: 1 };   // different shape (different order)
```

| Inline cache state | Shapes seen at a call site | Speed |
|---|---|---|
| Monomorphic | 1 | Fastest |
| Polymorphic | 2–4 | OK |
| Megamorphic | Many | Slow generic lookup |

Practical habits (measure before micro-optimizing):

- Initialize all fields in the constructor, in the same order.
- Avoid `delete obj.prop` in hot objects — set to `undefined` or use a `Map`.
- Keep arrays homogeneous (`[1, 2, 3]`, not `[1, 'a', {}]`) and avoid holes.

## 4. Memory: stack and heap

| | Call stack | Heap |
|---|---|---|
| Holds | Execution contexts/frames, return addresses, local slots | Objects, arrays, functions, closures' environments |
| Order | LIFO | Unordered |
| Managed by | Function call/return | Garbage collector |
| Failure | `RangeError: Maximum call stack size exceeded` | Out-of-memory / leaks |

"Primitives on the stack, objects on the heap" is a teaching simplification — engines
place data as they like. What matters semantically: **primitives are immutable values;
objects are accessed through references.**

## 5. Garbage collection

An object stays alive while it is **reachable** from a root (global object, the
current stack, live closures, active timers/listeners/handles).

- **Mark and sweep**: mark everything reachable from roots, free the rest. Handles cycles.
- **Reference counting** (historic): fails on cycles — not used by modern JS engines
  for JS objects.
- **Generational GC** (V8 "Orinoco"): most objects die young.
  - **Young generation** — small, collected often by a fast copying *scavenger* (minor GC).
  - **Old generation** — survivors; collected by mark-sweep-compact (major GC), with
    incremental, concurrent and parallel marking to keep pauses short.

### Common leaks in frontend apps

| Leak | Fix |
|---|---|
| Event listeners never removed | `removeEventListener`, `{ signal }`, or effect cleanup |
| `setInterval` never cleared | `clearInterval` on unmount |
| Detached DOM nodes still referenced from JS | Drop references when removing nodes |
| Closures capturing large objects | Capture only what you need |
| Unbounded caches / module-level arrays | Size limits (LRU), `WeakMap` keyed by objects |
| Subscriptions (WebSocket, store) not unsubscribed | Unsubscribe in cleanup |

Finding them: DevTools **Memory** → take heap snapshots before/after an action and
compare, filter by "Detached", use the allocation timeline.

## 6. Execution context

An **execution context** is the environment in which code is evaluated. One is created
for global code, for **every function call**, for each module, and for `eval`.

It contains:

- **LexicalEnvironment** — `let`, `const`, `class`, function declarations, plus a
  pointer to the **outer** environment (this pointer chain is the scope chain).
- **VariableEnvironment** — `var` bindings.
- **`this` binding** (and for functions: `arguments`, `new.target`, `super` home object).

Each context goes through two phases:

1. **Creation (memory) phase** — bindings are created:
   - function declarations → fully initialized with the function,
   - `var` → initialized to `undefined`,
   - `let` / `const` / `class` → created but **uninitialized** (the **TDZ**).
2. **Execution phase** — code runs line by line, assigning values.

```js
console.log(a);        // undefined   (var hoisted, initialized to undefined)
console.log(greet());  // "hi"        (function declaration fully hoisted)
// console.log(b);     // ReferenceError: Cannot access 'b' before initialization
// sayBye();           // TypeError: sayBye is not a function (it's undefined)

var a = 1;
let b = 2;
function greet() { return 'hi'; }
var sayBye = function () { return 'bye'; };
```

| Declaration | Hoisted? | Initial value before its line | Scope |
|---|---|---|---|
| `var` | Yes | `undefined` | Function |
| `let` / `const` | Yes | Uninitialized (TDZ → ReferenceError) | Block |
| `class` | Yes | Uninitialized (TDZ) | Block |
| Function declaration | Yes | The function | Function (block in strict mode) |
| Function expression / arrow | Only the variable | Depends on `var`/`let`/`const` | — |
| `import` | Yes | Linked before module code runs | Module |

### The call stack in action

```js
function multiply(a, b) { return a * b; }
function square(n) { return multiply(n, n); }
function printSquare(n) { console.log(square(n)); }
printSquare(4);
```

```
push global → push printSquare → push square → push multiply
pop multiply (16) → pop square → push console.log → pop → pop printSquare → (global done)
```

## 7. Scope and the scope chain

Scope types: **global**, **module**, **function**, **block** (`let`/`const`/`class`
inside `{}`).

JavaScript uses **lexical (static) scoping**: a function's scope chain is fixed by
**where it is written**, not where it is called.

```js
const x = 'global';

function outer() {
  const x = 'outer';
  return function inner() {
    return x;
  };
}

function caller() {
  const x = 'caller';
  return outer()();
}

caller(); // "outer" — inner looks up where it was defined
```

Lookup walks outward: current scope → outer → … → global → `ReferenceError`.
An inner variable with the same name **shadows** the outer one.

## 8. Closures

A **closure** is a function together with references to the variables of the scope it
was created in. Those variables stay alive as long as the function is reachable.

```js
function createCounter() {
  let count = 0;                 // private — nothing outside can touch it
  return {
    increment: () => ++count,
    get: () => count,
  };
}

const counter = createCounter();
counter.increment();
counter.increment();
counter.get(); // 2
```

Closures capture **bindings (variables), not values**:

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 3 3 3 (one shared i)
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i)); // 0 1 2 (new i per iteration)
```

Uses: data privacy, factories, memoization, debounce/throttle, module pattern, React
hooks. Cost: retained memory; in React, a callback closing over old state is a
**stale closure**.

## 9. `this`

`this` is decided **at call time** (arrow functions excepted). Rules, highest priority first:

| Rule | Call | `this` |
|---|---|---|
| `new` binding | `new Foo()` | The new object |
| Explicit binding | `fn.call(obj)`, `fn.apply(obj)`, `fn.bind(obj)()` | `obj` |
| Implicit binding | `obj.method()` | `obj` (whatever is left of the dot) |
| Default binding | `fn()` | `undefined` in strict mode; `globalThis` in sloppy mode |
| Arrow function | any | `this` of the enclosing scope, cannot be changed |

```js
// Inside an ES module (strict mode, top-level `this` is undefined)
const user = {
  name: 'Asha',
  regular() { return this?.name; },
  arrow: () => this?.name,          // outer `this` (undefined here), never user
  delayed() {
    setTimeout(() => console.log(this.name), 0); // arrow keeps delayed's this
  },
};

user.regular();             // "Asha"
const fn = user.regular;
fn();                       // undefined — lost implicit binding
user.arrow();               // undefined
user.delayed();             // "Asha"
user.regular.call({ name: 'Ravi' }); // "Ravi"
```

DOM: inside a **regular-function** event handler, `this` is `event.currentTarget`.

## 10. Strict mode and modules

Strict mode (`'use strict'`, automatic inside **ES modules** and **class bodies**):

- assigning to an undeclared variable throws instead of creating a global,
- `this` is `undefined` in plain function calls,
- writing to read-only properties throws,
- `with` is forbidden; duplicate parameter names are errors.

| | ES modules (`import`/`export`) | CommonJS (`require`) |
|---|---|---|
| Loading | Static, analyzed before running (enables tree shaking) | Dynamic, at runtime |
| Execution | Async-capable, deferred in browsers | Synchronous |
| Bindings | **Live** read-only bindings | Copy of `module.exports` value at require time |
| Top-level `await` | Yes | No |
| `this` at top level | `undefined` | `module.exports` |
| Strict | Always | Opt-in |

Each module is evaluated **once** and cached; every importer shares the same instance
(useful for singletons, dangerous for accidental shared state).

## 11. Single-threaded but concurrent

There is one call stack per agent (each window and each worker). JS never runs two
pieces of your code at the same time on that stack — every function **runs to
completion**. Waiting (timers, network) happens inside the host, and callbacks come
back through the event loop. True parallelism needs workers. → [page 04](04-event-loop-and-scheduling.md).

## 12. Interview checks

1. Engine vs runtime: where do `setTimeout` and `Promise` each come from?
2. What are Ignition and TurboFan? What is deoptimization?
3. What is a hidden class? Why does property order matter?
4. How does GC decide what to free? Name four frontend memory leaks.
5. Explain the creation and execution phases using `var`, `let` and a function declaration.
6. What is the TDZ?
7. Define closure. Why does the `var` loop print `3 3 3`?
8. List the four `this` rules in priority order. How are arrows different?
9. ESM vs CommonJS — what are live bindings?
10. "JS is single-threaded" — then how does `fetch` not block?

Previous: [02 — Inside the browser](02-browser-internals-and-rendering.md) · Next: [04 — Event loop and scheduling](04-event-loop-and-scheduling.md)
