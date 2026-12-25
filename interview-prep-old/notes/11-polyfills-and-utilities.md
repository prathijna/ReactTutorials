# 11 — Polyfills and must-know utilities

## 1. What a polyfill is (and isn't)

| Term | Meaning | Example |
|---|---|---|
| **Polyfill** | Runtime code that implements a missing **API** | `Array.prototype.at`, `Promise.allSettled` |
| **Transpilation** | Build-time rewrite of new **syntax** into old syntax | `?.`, `class`, `async` → ES5 via Babel/SWC |
| **Ponyfill** | Same idea, exported as a function instead of patching globals | `import at from 'array-at'` |
| **Shim** | Broader term for any compatibility layer | — |

You can't polyfill syntax (`?.` won't parse in an old engine) — that needs transpiling.
In real projects, use **core-js** (via Babel/SWC preset-env and a browserslist target)
instead of hand-written prototype patches.

Installing a polyfill safely:

```js
function define(proto, name, fn) {
  if (typeof proto[name] === 'function') return;   // feature-detect: never overwrite native
  Object.defineProperty(proto, name, {
    value: fn,
    writable: true,
    configurable: true,
    enumerable: false,                              // keep it out of for...in
  });
}
```

### What interviewers look for

1. Correct `this` handling (`thisArg`, regular `function` not arrow on prototypes).
2. Input validation: `TypeError` if the callback isn't a function.
3. Spec edge cases: holes in sparse arrays, `length` captured once, empty input.
4. Not mutating the input; returning the right type.
5. Talking through test cases: empty array, sparse array, `NaN`, cycles, errors.

The examples below use `my*` names so they can be practiced next to the natives.
Tested reference versions: [drills/polyfills.solutions.js](../drills/polyfills.solutions.js).

## 2. Array methods

### `map`

```js
define(Array.prototype, 'myMap', function (callback, thisArg) {
  if (this == null) throw new TypeError('myMap called on null or undefined');
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const list = Object(this);
  const length = list.length >>> 0;          // captured once: appended items aren't visited
  const result = new Array(length);
  for (let i = 0; i < length; i++) {
    if (i in list) result[i] = callback.call(thisArg, list[i], i, list); // holes stay holes
  }
  return result;
});

[1, 2, 3].myMap(x => x * 2); // [2, 4, 6]
```

### `filter`

```js
define(Array.prototype, 'myFilter', function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const list = Object(this);
  const length = list.length >>> 0;
  const result = [];
  for (let i = 0; i < length; i++) {
    if (!(i in list)) continue;
    const value = list[i];
    if (callback.call(thisArg, value, i, list)) result.push(value);
  }
  return result;
});
```

### `reduce`

The tricky part: distinguishing "no initial value" from "initial value is `undefined`".

```js
define(Array.prototype, 'myReduce', function (callback, ...initial) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const list = Object(this);
  const length = list.length >>> 0;
  let i = 0;
  let acc;

  if (initial.length > 0) {
    acc = initial[0];
  } else {
    while (i < length && !(i in list)) i++;  // first present element
    if (i >= length) throw new TypeError('Reduce of empty array with no initial value');
    acc = list[i++];
  }

  for (; i < length; i++) {
    if (i in list) acc = callback(acc, list[i], i, list);
  }
  return acc;
});

[1, 2, 3].myReduce((sum, x) => sum + x, 0); // 6
[].myReduce((a, b) => a + b);               // TypeError
```

### `forEach`, `find`, `some`

```js
define(Array.prototype, 'myForEach', function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const list = Object(this);
  const length = list.length >>> 0;
  for (let i = 0; i < length; i++) {
    if (i in list) callback.call(thisArg, list[i], i, list);
  }
  // returns undefined, can't break
});

define(Array.prototype, 'myFind', function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const list = Object(this);
  const length = list.length >>> 0;
  for (let i = 0; i < length; i++) {        // find does NOT skip holes
    const value = list[i];
    if (callback.call(thisArg, value, i, list)) return value;
  }
  return undefined;
});

define(Array.prototype, 'mySome', function (callback, thisArg) {
  const list = Object(this);
  for (let i = 0; i < list.length; i++) {
    if (i in list && callback.call(thisArg, list[i], i, list)) return true;
  }
  return false;
});
```

### `flat`

```js
define(Array.prototype, 'myFlat', function (depth = 1) {
  const result = [];
  (function visit(arr, d) {
    for (let i = 0; i < arr.length; i++) {
      if (!(i in arr)) continue;               // flat removes holes
      const item = arr[i];
      if (Array.isArray(item) && d > 0) visit(item, d - 1);
      else result.push(item);
    }
  })(this, depth);
  return result;
});

[1, [2, [3, [4]]]].myFlat(Infinity); // [1, 2, 3, 4]
```

## 3. Function methods

### `call` and `apply`

Trick: temporarily make the function a method of the target object so implicit
binding sets `this`.

```js
define(Function.prototype, 'myCall', function (thisArg, ...args) {
  if (typeof this !== 'function') throw new TypeError('myCall must be called on a function');
  const context = thisArg == null ? globalThis : Object(thisArg);
  const key = Symbol('fn');                    // unique key — can't clash with real props
  context[key] = this;
  try {
    return context[key](...args);
  } finally {
    delete context[key];
  }
});

define(Function.prototype, 'myApply', function (thisArg, args) {
  return this.myCall(thisArg, ...(args ?? []));
});
```

Limitations worth stating: it follows sloppy-mode `this` rules (strict functions
natively receive `undefined`/primitives as-is), and it fails on frozen objects.

### `bind`

```js
define(Function.prototype, 'myBind', function (thisArg, ...boundArgs) {
  if (typeof this !== 'function') throw new TypeError('myBind must be called on a function');
  const target = this;
  return function bound(...args) {
    if (new.target) return new target(...boundArgs, ...args); // `new` ignores bound this
    return target.apply(thisArg, [...boundArgs, ...args]);
  };
});

function greet(greeting, name) { return `${greeting} ${name}, from ${this.team}`; }
const hi = greet.myBind({ team: 'web' }, 'Hi');
hi('Asha'); // "Hi Asha, from web"
```

## 4. Promise combinators

```js
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);       // all([]) resolves immediately
    items.forEach((item, i) => {
      Promise.resolve(item).then(value => {             // wrap non-promises
        results[i] = value;                             // keep input order
        if (--remaining === 0) resolve(results);
      }, reject);                                       // first rejection wins
    });
  });
}

function promiseAllSettled(iterable) {
  return promiseAll(Array.from(iterable, item =>
    Promise.resolve(item).then(
      value => ({ status: 'fulfilled', value }),
      reason => ({ status: 'rejected', reason }),
    ),
  ));
}

function promiseRace(iterable) {
  return new Promise((resolve, reject) => {
    for (const item of iterable) Promise.resolve(item).then(resolve, reject);
  });                                                   // race([]) stays pending forever
}

function promiseAny(iterable) {
  return new Promise((resolve, reject) => {
    const items = Array.from(iterable);
    const errors = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return reject(new AggregateError([], 'All promises were rejected'));
    items.forEach((item, i) => {
      Promise.resolve(item).then(resolve, reason => {
        errors[i] = reason;
        if (--remaining === 0) reject(new AggregateError(errors, 'All promises were rejected'));
      });
    });
  });
}
```

## 5. Object utilities

### `Object.create`

```js
function objectCreate(proto) {
  if (proto !== null && typeof proto !== 'object' && typeof proto !== 'function') {
    throw new TypeError('Object prototype may only be an Object or null');
  }
  function F() {}
  F.prototype = proto;
  const obj = new F();
  if (proto === null) Object.setPrototypeOf(obj, null); // new F() would fall back to Object.prototype
  return obj;
}
```

`new` and `instanceof` implementations: [page 08](08-prototypes-classes-and-oop.md).

### Deep clone (handles cycles, Date, RegExp, Map, Set)

```js
function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value; // primitives; functions shared
  if (seen.has(value)) return seen.get(value);                    // cycles / shared refs

  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);

  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    value.forEach((v, k) => copy.set(deepClone(k, seen), deepClone(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach(v => copy.add(deepClone(v, seen)));
    return copy;
  }

  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);                                // register BEFORE recursing
  for (const key of [...Object.keys(value), ...Object.getOwnPropertySymbols(value)]) {
    copy[key] = deepClone(value[key], seen);
  }
  return copy;
}

const a = { name: 'x', when: new Date(), tags: new Set(['t']) };
a.self = a;
const b = deepClone(a);
b.self === b;   // true — cycle preserved
b.when !== a.when; // true
```

Scope to mention: getters are invoked (values copied, descriptors not), class
instances keep their prototype, functions are shared. In production prefer
`structuredClone` when its limits are acceptable.

### Deep equal

```js
function deepEqual(a, b, seen = new WeakMap()) {
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return true; // policy: NaN equals NaN, 0 equals -0
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;

  if (seen.get(a) === b) return true;                  // already comparing this pair (cycle)
  seen.set(a, b);

  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp) return a.source === b.source && a.flags === b.flags;
  if (a instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [key, value] of a) {
      if (!b.has(key) || !deepEqual(value, b.get(key), seen)) return false;
    }
    return true;
  }
  if (a instanceof Set) {
    if (a.size !== b.size) return false;
    for (const value of a) if (!b.has(value)) return false; // members compared by identity
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(key => Object.hasOwn(b, key) && deepEqual(a[key], b[key], seen));
}

deepEqual({ a: [1, { b: NaN }] }, { a: [1, { b: NaN }] }); // true
deepEqual([1, 2], { 0: 1, 1: 2 });                         // false — different prototypes
```

State your policy choices aloud: `NaN`, `±0`, prototypes, Map keys and Set members
by identity (deep Set comparison is O(n²)), symbol keys ignored.

### Safe path access (`lodash.get`)

```js
function get(obj, path, fallback) {
  const keys = Array.isArray(path)
    ? path
    : path.replace(/\[(\w+)\]/g, '.$1').split('.').filter(Boolean);
  let current = obj;
  for (const key of keys) {
    if (current == null) return fallback;
    current = current[key];
  }
  return current === undefined ? fallback : current;
}

get({ user: { addresses: [{ city: 'Pune' }] } }, 'user.addresses[0].city'); // "Pune"
get({}, 'a.b.c', 'n/a');                                                   // "n/a"
```

### Flatten a nested object

```js
function flattenObject(obj, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const isPlainObject = value !== null && typeof value === 'object' && !Array.isArray(value)
      && Object.getPrototypeOf(value) === Object.prototype;
    if (isPlainObject && Object.keys(value).length > 0) flattenObject(value, path, out);
    else out[path] = value;
  }
  return out;
}

flattenObject({ a: 1, b: { c: 2, d: { e: 3 } } }); // { a: 1, 'b.c': 2, 'b.d.e': 3 }
```

## 6. Patterns that are really "polyfills of behavior"

### Event emitter (pub/sub)

```js
class EventEmitter {
  #listeners = new Map();

  on(event, listener) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(listener);
    return () => this.off(event, listener);           // unsubscribe handle
  }

  once(event, listener) {
    const off = this.on(event, (...args) => {
      off();
      listener(...args);
    });
    return off;
  }

  off(event, listener) {
    this.#listeners.get(event)?.delete(listener);
  }

  emit(event, ...args) {
    // copy: listeners added/removed during emit don't affect this round
    for (const listener of [...(this.#listeners.get(event) ?? [])]) listener(...args);
  }
}
```

### LRU cache (Map keeps insertion order)

```js
class LRUCache {
  #capacity;
  #map = new Map();

  constructor(capacity) { this.#capacity = capacity; }

  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value);                         // move to "most recent" end
    return value;
  }

  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.#capacity) {
      this.#map.delete(this.#map.keys().next().value); // first key = least recent
    }
  }
}
```

### `setInterval` with `setTimeout`

```js
function mySetInterval(fn, ms) {
  let id;
  const tick = () => {
    id = setTimeout(tick, ms);
    fn();
  };
  id = setTimeout(tick, ms);
  return () => clearTimeout(id);
}
```

## 7. Where the rest live

| Utility | Page |
|---|---|
| `debounce`, `throttle`, `memoize`, `once`, `curry`, `pipe`/`compose` | [07](07-functions-and-functional-programming.md) |
| `new`, `instanceof`, prototype inheritance | [08](08-prototypes-classes-and-oop.md) |
| Promise implementation, `promisify`, pool, retry, DataLoader | [09](09-async-javascript.md) |
| Microtask batcher, `yieldToMain` | [04](04-event-loop-and-scheduling.md) |
| `deepFreeze`, `groupBy` usage | [05](05-values-types-and-objects.md), [06](06-control-flow-and-collections.md) |

## 8. Interview checks

1. Polyfill vs transpile — which handles `?.` and which handles `Array.prototype.at`?
2. Why use `Object.defineProperty` and feature detection when polyfilling?
3. Write `map`, `filter`, `reduce` with holes and `thisArg` handled.
4. Why does `reduce` throw on an empty array without an initial value?
5. Implement `call`, `apply`, `bind`. What happens with `new` on a bound function?
6. Implement `Promise.all` and `Promise.any`. What do they return for empty input?
7. Implement `deepClone` that survives cycles. What about Date, Map, functions?
8. Implement `deepEqual`. What policy decisions did you make?
9. Implement an event emitter with `once` and unsubscribe.
10. Implement an LRU cache in O(1).

Previous: [10 — Iterators and generators](10-iterators-and-generators.md) · Next: [12 — DOM, events and vanilla components](12-dom-events-and-vanilla-components.md)
