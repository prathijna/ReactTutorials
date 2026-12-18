# 07 — Functions as objects and functional programming

## 1. Functions are first-class objects

A function is an object with an internal `[[Call]]` slot. Everything you can do with
an object, you can do with a function:

```js
function greet(name) { return `Hi ${name}`; }

greet.name;        // "greet"
greet.length;      // 1 — number of declared params (before defaults/rest)
greet.callCount = 0;              // attach your own properties
typeof greet;      // "function"
greet instanceof Object; // true

const fns = [greet, Math.max];    // store in arrays/objects
const run = (fn, arg) => fn(arg); // pass as argument
const make = () => greet;         // return from functions
```

Real use of "function as object": attaching state or helpers to a function.

```js
function memoized(n) {
  memoized.cache ??= new Map();
  if (!memoized.cache.has(n)) memoized.cache.set(n, expensive(n));
  return memoized.cache.get(n);
}

debounced.cancel = () => clearTimeout(timer); // lodash's debounce exposes .cancel/.flush
```

## 2. Ways to define functions

| Form | Hoisted | Own `this` | `arguments` | Can `new` | Has `prototype` |
|---|---|---|---|---|---|
| Declaration `function f() {}` | Fully | Yes (call-time) | Yes | Yes | Yes |
| Expression `const f = function () {}` | Variable only | Yes | Yes | Yes | Yes |
| Arrow `const f = () => {}` | Variable only | **No — lexical** | **No** | **No** | No |
| Method shorthand `{ f() {} }` | — | Yes | Yes | No | No |
| Class method | — | Yes | Yes | No | No |
| Generator `function* f() {}` | Fully | Yes | Yes | No | Yes |
| Async `async function f() {}` | Fully | Yes | Yes | No | No |

Arrow functions are ideal for callbacks that should keep the outer `this`; regular
functions/methods for object methods that need their own `this`.

### Parameters

```js
function create(name, role = 'viewer', ...tags) { // default + rest
  return { name, role, tags };
}
create.length; // 1

function legacy() {
  return Array.from(arguments); // array-like, not available in arrows
}
```

Default parameter expressions are evaluated **at call time**, left to right, and can
use earlier parameters: `function f(a, b = a * 2) {}`.

## 3. `call`, `apply`, `bind`

```js
function intro(greeting, punctuation) {
  return `${greeting}, I'm ${this.name}${punctuation}`;
}
const asha = { name: 'Asha' };

intro.call(asha, 'Hi', '!');         // args individually
intro.apply(asha, ['Hello', '.']);   // args as an array
const bound = intro.bind(asha, 'Hey'); // returns a new function, partially applied
bound('?');                          // "Hey, I'm Asha?"
bound.call({ name: 'Ravi' }, '!');   // still Asha — bound `this` can't be overridden
```

`new bound()` ignores the bound `this` (the `new` rule wins). Implementations are on
[page 11](11-polyfills-and-utilities.md).

## 4. Closures in practice

```js
// Function factory
const multiplier = factor => n => n * factor;
const double = multiplier(2);
double(5); // 10

// Module pattern (private state before classes had #private)
const cart = (() => {
  const items = [];
  return {
    add: item => items.push(item),
    count: () => items.length,
  };
})();

// once
function once(fn) {
  let done = false;
  let result;
  return function (...args) {
    if (!done) {
      done = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}
```

## 5. Higher-order functions (HOFs)

A HOF **takes** and/or **returns** a function: `map`, `filter`, `reduce`,
`addEventListener`, `setTimeout`, `debounce`, React's `memo`, HOCs, middleware.

```js
const withLogging = fn => (...args) => {
  console.log(`calling ${fn.name}`, args);
  const result = fn(...args);
  console.log('result', result);
  return result;
};
const loggedAdd = withLogging((a, b) => a + b);
```

## 6. Functional programming principles

| Principle | Meaning | Frontend example |
|---|---|---|
| **Pure functions** | Same input → same output; no side effects | Reducers, selectors, formatters |
| **Immutability** | Never change data; create new versions | React state updates, Redux |
| **First-class / higher-order functions** | Functions as values | Callbacks, hooks, middleware |
| **Composition** | Build big behavior from small functions | `pipe(trim, toLower, slugify)` |
| **Declarative** | Say *what*, not *how* | `items.filter(isActive)` vs index loops; JSX |
| **Side effects at the edges** | Keep core logic pure; isolate I/O | `useEffect`, thunks, sagas, services |
| **Referential transparency** | A call can be replaced by its value | Enables memoization and safe caching |

```js
// Impure: depends on and changes outside state
let total = 0;
function addToTotal(x) { total += x; return total; }

// Pure
const add = (a, b) => a + b;

// Impure → pure: pass dependencies in, return new data
const addItem = (cart, item) => ({ ...cart, items: [...cart.items, item] });
```

### Immutable update patterns

```js
const state = { user: { name: 'A', prefs: { theme: 'light' } }, todos: [{ id: 1, done: false }] };

const next = {
  ...state,
  user: { ...state.user, prefs: { ...state.user.prefs, theme: 'dark' } },
  todos: state.todos.map(t => (t.id === 1 ? { ...t, done: true } : t)),
};
// Unchanged branches keep their identity → cheap === change detection (React.memo, selectors)
```

For deep updates, Immer lets you write "mutating" code on a draft and produces an
immutable result.

## 7. Currying and partial application

- **Currying**: transform `f(a, b, c)` into `f(a)(b)(c)`.
- **Partial application**: fix some arguments now, supply the rest later (`bind` does this).

```js
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}

const volume = (l, w, h) => l * w * h;
const curriedVolume = curry(volume);
curriedVolume(2)(3)(4);  // 24
curriedVolume(2, 3)(4);  // 24

// Practical: reusable event handlers / API helpers
const request = method => url => body => fetch(url, { method, body: JSON.stringify(body) });
const post = request('POST');
const createUser = post('/api/users');
```

Infinite currying puzzle: `sum(1)(2)(3)()` → 6.

```js
const sum = a => b => (b === undefined ? a : sum(a + b));
sum(1)(2)(3)(); // 6
```

## 8. Composition: `pipe` and `compose`

```js
const pipe = (...fns) => input => fns.reduce((acc, fn) => fn(acc), input);       // left → right
const compose = (...fns) => input => fns.reduceRight((acc, fn) => fn(acc), input); // right → left

const slugify = pipe(
  s => s.trim(),
  s => s.toLowerCase(),
  s => s.replace(/[^a-z0-9]+/g, '-'),
  s => s.replace(/^-|-$/g, ''),
);
slugify('  Hello World! 2026 '); // "hello-world-2026"
```

## 9. Memoization, debounce and throttle

```js
function memoize(fn, keyFn = (...args) => JSON.stringify(args)) {
  const cache = new Map();
  return function (...args) {
    const key = keyFn(...args);
    if (!cache.has(key)) cache.set(key, fn.apply(this, args));
    return cache.get(key);
  };
}
```

| | Debounce | Throttle |
|---|---|---|
| Behavior | Run **after** calls stop for `wait` ms | Run **at most once** per `wait` ms |
| Analogy | Elevator door waits until people stop entering | Machine gun's fire rate |
| Use | Search-as-you-type, resize end, autosave | Scroll position, mousemove, rate-limited buttons |

```js
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

function throttle(fn, wait) {
  let last = 0;
  let timer = null;
  let latestArgs;
  let latestThis;
  return function (...args) {
    const remaining = wait - (Date.now() - last);
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      last = Date.now();
      fn.apply(this, args);
    } else {
      latestArgs = args;
      latestThis = this;
      timer ??= setTimeout(() => {         // trailing call so the last event isn't lost
        last = Date.now();
        timer = null;
        fn.apply(latestThis, latestArgs);
      }, remaining);
    }
  };
}
```

Tested versions with leading/trailing options are in [drills/polyfills.solutions.js](../drills/polyfills.solutions.js).

## 10. Recursion

```js
function sumTree(node) {
  return node.value + (node.children ?? []).reduce((s, child) => s + sumTree(child), 0);
}
```

- Every recursive call adds a stack frame; very deep recursion → `RangeError`.
- Proper tail calls are in the spec but only Safari implements them — don't rely on it.
- Convert deep recursion to an explicit stack/queue loop when input depth is unbounded.

## 11. Class-based vs functional programming

| | OOP / class-based | Functional |
|---|---|---|
| Unit | Objects bundling state + behavior | Functions transforming data |
| State | Encapsulated, often mutable | Immutable values passed through |
| Reuse | Inheritance, polymorphism | Composition, HOFs |
| Strength | Modeling entities with lifecycle and identity | Predictable, testable data flow |
| Risk | Deep hierarchies, hidden shared state | Allocation overhead, unfamiliar abstractions |

In practice JS mixes both:

- **React today is function-first**: components are functions of props/state, hooks
  isolate effects, state is immutable. Class components remain only for error
  boundaries (or legacy code).
- **Classes still fit** long-lived stateful services: a WebSocket client, an API
  SDK, an event emitter, a cache, domain models, custom errors.

```js
// Same feature, two styles
class Counter {
  #count = 0;
  increment() { this.#count++; return this.#count; }
}

const increment = count => count + 1; // FP: state lives outside, function stays pure
```

Interview line: *"I default to functions and composition for UI and data
transformations, and use classes where identity and lifecycle matter — e.g. a
connection manager."*

## 12. Interview checks

1. In what ways is a function an object? Show `name`, `length` and a custom property.
2. Arrow vs regular function — five differences.
3. `call` vs `apply` vs `bind`. Can you re-bind a bound function?
4. Write `once`, `memoize`, `curry`, `pipe`.
5. Debounce vs throttle — real use case for each; implement both.
6. What is a pure function? Make an impure function pure.
7. Show an immutable nested update. Why does React care?
8. Currying vs partial application?
9. When would you choose a class over functions in a React codebase?

Previous: [06 — Control flow and collections](06-control-flow-and-collections.md) · Next: [08 — Prototypes, classes and OOP](08-prototypes-classes-and-oop.md)
