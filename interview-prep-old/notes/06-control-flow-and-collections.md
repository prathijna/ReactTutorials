# 06 — Conditions, loops and synchronous collections

## 1. Conditions

```js
if (score >= 90) grade = 'A';
else if (score >= 75) grade = 'B';
else grade = 'C';

const label = isAdmin ? 'Admin' : 'User';     // ternary — expressions only

isLoggedIn && showDashboard();                // runs only if truthy
const name = input || 'Anonymous';            // falls back on any falsy
const pageSize = options.pageSize ?? 20;      // falls back only on null/undefined
```

### `switch` uses `===` and falls through

```js
switch (status) {
  case 'loading':
    return <Spinner />;
  case 'error':
  case 'timeout':          // grouped cases via fall-through
    return <ErrorView />;
  default:
    return <Content />;
}
```

### Prefer guard clauses and lookup maps over deep nesting

```js
// Guard clauses: exit early, keep the happy path flat
function checkout(cart, user) {
  if (!user) throw new Error('Login required');
  if (cart.items.length === 0) return { ok: false, reason: 'empty' };
  return placeOrder(cart, user);
}

// Lookup table instead of a long if/switch (strategy pattern)
const shippingCost = { standard: 50, express: 150, sameDay: 300 };
const cost = shippingCost[method] ?? shippingCost.standard;
```

## 2. Loops

| Loop | Iterates | `break`/`continue` | Works with `await` | Use for |
|---|---|---|---|---|
| `for (let i = 0; …)` | Index | Yes | Yes (sequential) | Index control, performance-critical loops |
| `for...of` | **Values** of any iterable (Array, String, Map, Set, NodeList, generator) | Yes | Yes (sequential) | Default choice for arrays |
| `for...in` | **Enumerable string keys**, including inherited | Yes | Yes | Plain objects only (prefer `Object.keys`) |
| `while` / `do...while` | Until condition false (`do` runs at least once) | Yes | Yes | Unknown iteration count |
| `arr.forEach` | Values | **No** (only by throwing) | **No** — doesn't wait | Side effects, simple cases |

```js
const fruits = ['apple', 'mango'];
for (const fruit of fruits) console.log(fruit);              // values
for (const [i, fruit] of fruits.entries()) console.log(i, fruit);
for (const key in { a: 1, b: 2 }) console.log(key);          // keys
for (const [key, value] of Object.entries({ a: 1 })) console.log(key, value);

outer: for (const row of grid) {     // labels break out of nested loops
  for (const cell of row) {
    if (cell === target) break outer;
  }
}
```

**Don't** use `for...in` on arrays: it yields string indices (`'0'`, `'1'`) and also
visits inherited enumerable properties.

### Loops with async work

```js
// Sequential: one after another (total time = sum)
for (const id of ids) {
  await saveItem(id);
}

// Parallel: all at once (total time ≈ slowest)
await Promise.all(ids.map(id => saveItem(id)));

// Bug: forEach doesn't await — "done" logs before saves finish
ids.forEach(async id => { await saveItem(id); });
console.log('done');
```

For "parallel but at most N at a time", see the promise pool on [page 09](09-async-javascript.md).

## 3. Arrays

### Creating

```js
const a = [1, 2, 3];
Array.from('abc');                          // ['a', 'b', 'c']
Array.from({ length: 3 }, (_, i) => i * 2); // [0, 2, 4]
Array.from(new Set([1, 1, 2]));             // [1, 2]
Array.of(7);                                // [7]  (vs new Array(7) → 7 empty slots)
new Array(3).fill(0);                       // [0, 0, 0]
```

### Mutating vs non-mutating (critical for React state)

| Mutates the original ❌ for state | Returns a new array ✅ |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `concat`, `[...arr, x]` |
| `splice` | `slice`, `toSpliced` (ES2023) |
| `sort` | `toSorted` (ES2023) |
| `reverse` | `toReversed` (ES2023) |
| `fill`, `copyWithin` | `with(index, value)` (ES2023) |
| `arr[i] = x`, `arr.length = 0` | `map`, `filter`, `flat`, `flatMap` |

### Transform and query methods

| Method | Returns | Notes |
|---|---|---|
| `map(fn)` | New array, same length | Transform each item |
| `filter(fn)` | New array of matches | |
| `reduce(fn, init)` | Single value | Always pass `init` (empty array without it throws) |
| `find` / `findLast` | First / last matching item or `undefined` | |
| `findIndex` / `findLastIndex` | Index or `-1` | |
| `some` / `every` | Boolean | Short-circuit; `every` on `[]` is `true` |
| `includes(x)` | Boolean | SameValueZero — finds `NaN` |
| `indexOf(x)` | Index or `-1` | Strict equality — can't find `NaN` |
| `flat(depth = 1)` / `flatMap(fn)` | New flattened array | `flat(Infinity)` for full depth |
| `at(-1)` | Last item | Negative indexing |
| `join(sep)` | String | |
| `Array.isArray(x)` | Boolean | |

```js
const orders = [
  { id: 1, user: 'asha', total: 500, status: 'paid' },
  { id: 2, user: 'ravi', total: 200, status: 'pending' },
  { id: 3, user: 'asha', total: 300, status: 'paid' },
];

const paidTotal = orders
  .filter(o => o.status === 'paid')
  .reduce((sum, o) => sum + o.total, 0);          // 800

const byId = Object.fromEntries(orders.map(o => [o.id, o]));   // index for O(1) lookup

const totalsByUser = orders.reduce((acc, o) => {
  acc[o.user] = (acc[o.user] ?? 0) + o.total;
  return acc;
}, {});                                            // { asha: 800, ravi: 200 }
```

### `sort` traps

```js
[10, 9, 1].sort();                 // [1, 10, 9] — default compares as strings!
[10, 9, 1].sort((a, b) => a - b);  // [1, 9, 10]
users.toSorted((a, b) => a.name.localeCompare(b.name)); // strings, locale-aware
```

`sort` is stable (since ES2019) and mutates — use `toSorted` or copy first in React.

### Holes and array-likes

- `[1, , 3]` has a **hole**; `forEach`/`map`/`filter` skip holes, `for...of` yields `undefined`.
- Array-likes (`arguments`, `NodeList`, `{ length: 2, 0: 'a', 1: 'b' }`) have indices
  and `length` but not array methods — convert with `Array.from` or spread (spread
  needs an iterable).

## 4. Map vs Object

```js
const cache = new Map();
cache.set(userObj, 'data');     // any key type, including objects
cache.get(userObj);
cache.has(userObj);
cache.delete(userObj);
cache.size;
for (const [key, value] of cache) { /* insertion order */ }
new Map(Object.entries(obj));   // object → map
Object.fromEntries(map);        // map → object
```

| | Object | Map |
|---|---|---|
| Key types | Strings and symbols | **Any** value |
| Order | Integer keys first, then insertion | Pure insertion order |
| Size | `Object.keys(o).length` | `map.size` |
| Iteration | Via `Object.entries` | Directly iterable |
| Prototype key collisions (`'__proto__'`, `'toString'`) | Possible | None |
| Frequent add/delete | Slower | Optimized for it |
| JSON | Native | Needs conversion |
| Best for | Fixed-shape records, JSON data | Dynamic dictionaries, caches, object keys |

## 5. Set

```js
const tags = new Set(['js', 'react', 'js']);  // { 'js', 'react' }
tags.add('css'); tags.has('js'); tags.delete('react'); tags.size;
const unique = [...new Set(array)];          // dedupe primitives

// ES2025 set methods (supported in current major browsers)
const a = new Set([1, 2, 3]);
const b = new Set([2, 3, 4]);
a.union(b);               // {1, 2, 3, 4}
a.intersection(b);        // {2, 3}
a.difference(b);          // {1}
a.symmetricDifference(b); // {1, 4}
a.isSubsetOf(b);          // false
```

`has` is O(1) on average versus O(n) for `array.includes` — convert to a Set when you
check membership in a loop.

## 6. WeakMap, WeakSet, WeakRef

| | Map / Set | WeakMap / WeakSet |
|---|---|---|
| Keys | Anything | Objects (and non-registered symbols) only |
| Holds keys strongly | Yes — prevents GC | **No** — entry vanishes when key is unreachable |
| Iterable / `size` | Yes | No |
| Use cases | General collections | Metadata per DOM node/object, private data, memoizing by object, cycle detection in deep clone |

```js
const clickCounts = new WeakMap();
function track(el) {
  clickCounts.set(el, (clickCounts.get(el) ?? 0) + 1);
} // removing `el` from the DOM and dropping references lets GC free the entry
```

`WeakRef` and `FinalizationRegistry` exist for advanced caching; GC timing is not
predictable, so don't build program logic on them.

## 7. Strings

Strings are immutable; every method returns a new string.

```js
const s = '  Hello, World  ';
s.trim();                     // "Hello, World"
s.includes('World');          // true
'abc'.at(-1);                 // "c"
'a-b-c'.split('-');           // ['a', 'b', 'c']
'a-b-c'.replaceAll('-', '/'); // "a/b/c"
'5'.padStart(3, '0');         // "005"
'hello'.slice(1, 3);          // "el"
'Hello'.startsWith('He');     // true
'résumé'.localeCompare('resume', 'en', { sensitivity: 'base' }); // 0
const msg = `Total: ${qty * price}`; // template literal
[...'👍🏽'].length;            // 2 code points; '👍🏽'.length is 4 UTF-16 units
```

## 8. Complexity cheat sheet

| Operation | Cost |
|---|---|
| `arr[i]`, `push`, `pop` | O(1) |
| `shift`, `unshift`, `splice` in the middle | O(n) |
| `includes`, `indexOf`, `find` | O(n) |
| `sort` | O(n log n) |
| `Map/Set` `get`/`set`/`has`/`delete` | O(1) average |
| Object property access | ~O(1) |
| `[...arr]`, `slice`, `map`, `filter` | O(n) and allocate |

Classic fix: nested `find` inside `map` is O(n·m) — build a `Map` index first for O(n + m).

## 9. Common interview snippets

```js
// Frequency count
const freq = words.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map());

// Chunk
const chunk = (arr, size) =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));

// Intersection of two arrays
const common = (a, b) => { const set = new Set(b); return a.filter(x => set.has(x)); };

// Unique by key
const uniqueBy = (arr, key) => [...new Map(arr.map(item => [item[key], item])).values()];
// note: keeps the LAST item for each key

// Flatten deeply without flat()
const flatten = arr => arr.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), []);
```

## 10. Interview checks

1. `for...in` vs `for...of`? Why not `for...in` on arrays?
2. Why can't you `break` out of `forEach`? Why doesn't it work with `await`?
3. Sequential vs parallel async in a loop — write both.
4. Which array methods mutate? What are the ES2023 non-mutating alternatives?
5. Why does `[10, 9, 1].sort()` give `[1, 10, 9]`?
6. `includes` vs `indexOf` with `NaN`?
7. When would you choose Map over Object? Set over Array?
8. What makes WeakMap "weak"? Give a real use case.
9. Group an array of objects by a property, three ways (`reduce`, `Object.groupBy`, `Map`).
10. Improve an O(n²) lookup with a Map.

Previous: [05 — Values, types and objects](05-values-types-and-objects.md) · Next: [07 — Functions and functional programming](07-functions-and-functional-programming.md)
