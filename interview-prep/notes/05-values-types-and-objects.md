# 05 — Values, types and objects

## 1. Primitive vs non-primitive

JavaScript has **7 primitive types** and **1 object type**.

| Primitive | Example | `typeof` |
|---|---|---|
| `string` | `'hi'` | `"string"` |
| `number` | `42`, `3.14`, `NaN`, `Infinity` | `"number"` |
| `bigint` | `9007199254740993n` | `"bigint"` |
| `boolean` | `true` | `"boolean"` |
| `undefined` | `undefined` | `"undefined"` |
| `symbol` | `Symbol('id')` | `"symbol"` |
| `null` | `null` | `"object"` ← historical bug |

Everything else is an **object** (non-primitive): plain objects, arrays, functions
(`typeof` → `"function"`), dates, regexes, Maps, Sets, errors, class instances, DOM nodes.

| | Primitive | Object |
|---|---|---|
| Mutability | Immutable — operations create new values | Mutable (unless frozen) |
| Assignment / passing | Copies the value | Copies the **reference** (both point to the same object) |
| Comparison with `===` | By value | By identity (same reference?) |
| Can have properties | No (temporary wrapper objects provide methods) | Yes |

```js
let a = 10;
let b = a;   // copy of the value
b++;
a;           // 10

const o1 = { n: 10 };
const o2 = o1;  // copy of the reference
o2.n++;
o1.n;           // 11 — same object

({ n: 1 }) === ({ n: 1 }); // false — different identities
```

**Pass by sharing**: JS always passes arguments by value, but for objects the value
*is a reference*. Reassigning a parameter doesn't affect the caller; mutating it does.

```js
function reassign(obj) { obj = { changed: true }; }
function mutate(obj) { obj.changed = true; }
const x = {};
reassign(x); // x is still {}
mutate(x);   // x is { changed: true }
```

**Autoboxing**: `'abc'.toUpperCase()` works because the engine temporarily wraps
the primitive in a `String` object. Never use `new String('a')` / `new Number(1)`.

## 2. `typeof`, `instanceof` and reliable checks

```js
typeof undefined;        // "undefined"
typeof undeclaredVar;    // "undefined" (no ReferenceError)
typeof null;             // "object"
typeof [];               // "object"
typeof function () {};   // "function"
typeof NaN;              // "number"

Array.isArray([]);                         // true — use this for arrays
value === null;                            // null check
Number.isNaN(value);                       // NaN check (global isNaN coerces)
Object.prototype.toString.call(new Date()); // "[object Date]"
[] instanceof Array;                       // true, but fails across iframes/realms
```

## 3. Numbers

- All `number`s are 64-bit IEEE-754 doubles: `0.1 + 0.2 === 0.30000000000000004`.
- Compare floats with a tolerance: `Math.abs(a - b) < Number.EPSILON`.
- Safe integers: up to `Number.MAX_SAFE_INTEGER` (2^53 − 1). Beyond that use `BigInt`.
- `NaN !== NaN`. `0 === -0` is `true`, but `Object.is(0, -0)` is `false`.
- Money: store integer minor units (paise/cents), format with `Intl.NumberFormat`.

```js
Number('42px');      // NaN
parseInt('42px', 10); // 42 — always pass the radix
(1234.5).toFixed(1);  // "1234.5" (string)
new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(123456.5);
// "₹1,23,456.50"
```

## 4. Coercion and equality

### Falsy values (everything else is truthy)

`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`.
Truthy surprises: `'0'`, `'false'`, `[]`, `{}`, `function(){}`.

### Three equality algorithms

| Algorithm | Used by | `NaN` equals `NaN` | `0` equals `-0` | Coerces types |
|---|---|---|---|---|
| `==` loose | `==` | No | Yes | **Yes** |
| `===` strict | `===`, `switch`, `indexOf` | No | Yes | No |
| SameValueZero | `includes`, `Map`, `Set` | **Yes** | Yes | No |
| SameValue | `Object.is` | **Yes** | **No** | No |

`==` rules worth knowing: `null == undefined` is `true` (and they equal nothing else);
objects are converted to primitives; booleans become numbers first.

```js
null == undefined; // true
null == 0;         // false
'1' == 1;          // true
true == '1';       // true  (true → 1, '1' → 1)
[] == false;       // true  ([] → '' → 0, false → 0)
[] == ![];         // true  (![] is false)
[1, NaN].includes(NaN); // true
[1, NaN].indexOf(NaN);  // -1
```

Rule: use `===` everywhere; `x == null` is the one common accepted shortcut for
"null or undefined".

### `+` and ToPrimitive

```js
1 + '2';       // "12" — if either side is a string, concatenate
'3' * '4';     // 12  — other arithmetic converts to numbers
[] + [];       // ""
[] + {};       // "[object Object]"
1 + null;      // 1
1 + undefined; // NaN
```

Objects convert via `Symbol.toPrimitive`, then `valueOf()`, then `toString()`
(order depends on the hint).

## 5. Objects: creating, reading, writing

```js
const key = 'role';
const user = {
  name: 'Asha',                // property
  [key]: 'admin',              // computed key
  greet() { return `Hi ${this.name}`; }, // method shorthand
  get initials() { return this.name[0]; }, // getter
};

user.name;            // dot access
user['name'];         // bracket access (dynamic keys)
user.address?.city;   // optional chaining → undefined, no throw
user.age ?? 18;       // nullish coalescing: only null/undefined fall back
user.count ||= 1;     // logical assignment (also &&=, ??=)
delete user.role;     // remove a property
'name' in user;       // true (checks prototype chain too)
Object.hasOwn(user, 'name'); // true (own property only)
```

`||` vs `??`: `0 || 10` → `10`, but `0 ?? 10` → `0`. Use `??` for defaults when
`0`, `''` and `false` are valid values.

### Destructuring and spread

```js
const { name, role = 'viewer', address: { city } = {}, ...rest } = user;
const [first, , third = 0, ...others] = [1, 2];

const merged = { ...defaults, ...overrides };   // later keys win, shallow
const updated = { ...user, name: 'Ravi' };      // immutable update
```

### Key order

Own keys are ordered: **integer-like keys ascending**, then **string keys in insertion
order**, then **symbols in insertion order**.

```js
Object.keys({ b: 1, 2: 1, a: 1, 1: 1 }); // ["1", "2", "b", "a"]
```

## 6. Object static methods (cheat sheet)

| Method | Returns / does |
|---|---|
| `Object.keys(o)` / `values` / `entries` | Own **enumerable string** keys / values / `[key, value]` pairs |
| `Object.fromEntries(iterable)` | Builds an object from pairs (inverse of `entries`) |
| `Object.assign(target, ...sources)` | Shallow copy of own enumerable props into `target` (invokes setters) |
| `Object.create(proto, descriptors?)` | New object with the given prototype (`null` → no prototype) |
| `Object.getPrototypeOf` / `setPrototypeOf` | Read/change `[[Prototype]]` (avoid changing — slow) |
| `Object.defineProperty(o, k, desc)` | Define with full control (defaults: not writable, not enumerable, not configurable) |
| `Object.getOwnPropertyDescriptor(s)` | Inspect descriptors |
| `Object.getOwnPropertyNames(o)` | Own string keys including non-enumerable |
| `Object.getOwnPropertySymbols(o)` | Own symbol keys |
| `Reflect.ownKeys(o)` | All own keys: strings + symbols, enumerable or not |
| `Object.hasOwn(o, k)` | Safer `hasOwnProperty` |
| `Object.freeze` / `isFrozen` | No add/remove/change (shallow) |
| `Object.seal` / `isSealed` | No add/remove; existing writable props can change |
| `Object.preventExtensions` | No add; can remove/change |
| `Object.groupBy(items, fn)` | `{ key: [items] }` (ES2024); `Map.groupBy` for non-string keys |
| `Object.is(a, b)` | SameValue equality |

```js
const people = [{ name: 'A', team: 'web' }, { name: 'B', team: 'api' }, { name: 'C', team: 'web' }];
Object.groupBy(people, p => p.team);
// { web: [{A}, {C}], api: [{B}] }

const prices = { apple: 100, mango: 250 };
const discounted = Object.fromEntries(
  Object.entries(prices).map(([item, price]) => [item, price * 0.9]),
);
```

## 7. Property descriptors, getters/setters

```js
const account = {};
Object.defineProperty(account, 'id', {
  value: 42,
  writable: false,     // can't reassign
  enumerable: false,   // hidden from keys / for...in / JSON.stringify
  configurable: false, // can't delete or redefine
});

const temperature = {
  _celsius: 0,
  get fahrenheit() { return this._celsius * 9 / 5 + 32; },
  set fahrenheit(f) { this._celsius = (f - 32) * 5 / 9; },
};
temperature.fahrenheit = 212;
temperature._celsius; // 100
```

**Data descriptor**: `value, writable, enumerable, configurable`.
**Accessor descriptor**: `get, set, enumerable, configurable`.

### Freeze is shallow

```js
const config = Object.freeze({ api: { url: '/v1' } });
config.api.url = '/v2';   // works! nested object isn't frozen

function deepFreeze(obj) {
  Object.values(obj).forEach(value => {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) deepFreeze(value);
  });
  return Object.freeze(obj);
}
```

## 8. Copying: shallow vs deep

```js
const original = { user: { name: 'Asha' }, tags: ['a'] };
const shallow = { ...original };
shallow.user.name = 'Ravi';
original.user.name; // "Ravi" — nested objects are shared
```

| Technique | Depth | Handles | Breaks on |
|---|---|---|---|
| `{...o}`, `Object.assign`, `arr.slice()` | Shallow | Everything at top level | Nested sharing |
| `JSON.parse(JSON.stringify(o))` | Deep | Plain data | Drops `undefined`/functions/symbols; Date → string; Map/Set → `{}`; `NaN` → `null`; throws on cycles and BigInt |
| `structuredClone(o)` | Deep | Cycles, Date, Map, Set, RegExp, typed arrays, Blob, errors | Throws on functions and DOM nodes; class instances become plain objects (prototype lost) |
| Custom `deepClone` | Deep | Whatever you implement | Your edge cases — see [page 11](11-polyfills-and-utilities.md) |
| Immer / immutable updates | Structural sharing | Copies only changed path | — (preferred in React state) |

## 9. Symbols, Proxy and Reflect

```js
const ID = Symbol('id');            // unique key, never collides
const user = { [ID]: 7, name: 'A' };
Object.keys(user);                  // ["name"] — symbols are skipped
JSON.stringify(user);               // '{"name":"A"}'
```

Well-known symbols customize language behavior: `Symbol.iterator` (for…of),
`Symbol.asyncIterator`, `Symbol.toPrimitive`, `Symbol.hasInstance` (instanceof).

**Proxy** intercepts operations on an object (get, set, has, deleteProperty…).
Vue 3's reactivity and Immer are built on it.

```js
function observable(target, onChange) {
  return new Proxy(target, {
    set(obj, key, value, receiver) {
      const ok = Reflect.set(obj, key, value, receiver);
      onChange(key, value);
      return ok;                          // must return true or strict mode throws
    },
  });
}
const state = observable({ count: 0 }, (k, v) => console.log(`${k} → ${v}`));
state.count++; // "count → 1"
```

`Reflect` provides the default behavior for each trap, so proxies can forward safely.

## 10. JSON

```js
JSON.stringify({ a: 1, b: undefined, c: () => {}, d: new Date(0) });
// '{"a":1,"d":"1970-01-01T00:00:00.000Z"}'

JSON.stringify(data, null, 2);                            // pretty print
JSON.stringify(user, ['name', 'email']);                  // whitelist keys
JSON.parse(text, (key, value) => key === 'createdAt' ? new Date(value) : value); // reviver
```

An object's `toJSON()` method controls its serialization (Date implements it).

## 11. Interview checks

1. List the primitive types. Why is `typeof null` `"object"`?
2. Pass by value vs pass by reference — what does JS actually do?
3. `==` vs `===` vs `Object.is` vs SameValueZero — give an example for each difference.
4. Why is `[] == ![]` true?
5. `||` vs `??`?
6. `Object.keys` vs `Object.getOwnPropertyNames` vs `Reflect.ownKeys` vs `for...in`?
7. `freeze` vs `seal` vs `preventExtensions`; is `freeze` deep?
8. Shallow vs deep copy. What does `JSON` cloning lose? What can't `structuredClone` copy?
9. What is a property descriptor? Write a getter/setter.
10. How does a Proxy enable reactivity?

Previous: [04 — Event loop and scheduling](04-event-loop-and-scheduling.md) · Next: [06 — Control flow and collections](06-control-flow-and-collections.md)
