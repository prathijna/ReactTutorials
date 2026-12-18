# Stage 2 — JavaScript trivia and polyfills

**Goal:** answer "what does this print and why?" questions confidently, explain the
language rule behind each answer, and write the common polyfills from memory with
their edge cases.

## 1. What this round tests

| Format | Example | Scored on |
|---|---|---|
| Rapid trivia | "What is `typeof null`?" | Correct + the *reason* in one sentence |
| Output prediction | A 6-line snippet with `var`, `this`, coercion | Step-by-step reasoning, not guessing |
| Concept explanation | "Explain closures with a real use case" | Definition → example → pitfall |
| Polyfill / utility | "Implement `Array.prototype.reduce`" | Correct semantics, edge cases, clean code, tests |

The interviewer cares more about **your reasoning** than the final answer. Always say
which rule applies: "this is hoisting", "this is the default `this` binding", "this is
ToPrimitive on an array".

## 2. Learning ladder

| Level | Topic | Read | Must be able to… |
|---|---|---|---|
| 0 | Values, types, operators, conditions, loops | [notes 05](../notes/05-values-types-and-objects.md), [06](../notes/06-control-flow-and-collections.md) | List primitives; explain `==` vs `===`; pick the right loop; use array methods without mutating |
| 1 | Execution context, hoisting, TDZ, scope, closures, `this` | [notes 03 §6–§9](../notes/03-js-engine-and-execution.md#6-execution-context) | Predict any hoisting/closure/`this` snippet |
| 2 | Objects, descriptors, copying, prototypes, classes | [notes 05](../notes/05-values-types-and-objects.md), [08](../notes/08-prototypes-classes-and-oop.md) | Draw the prototype chain; implement `new`, `instanceof`, inheritance |
| 3 | Functions and FP: HOFs, `call/apply/bind`, curry, compose, debounce, throttle | [notes 07](../notes/07-functions-and-functional-programming.md) | Write each utility from memory |
| 4 | Iterators, generators, Symbols, Proxy, modules, engine internals | [notes 10](../notes/10-iterators-and-generators.md), [05 §9](../notes/05-values-types-and-objects.md#9-symbols-proxy-and-reflect), [03 §2–§5](../notes/03-js-engine-and-execution.md#2-the-engine-pipeline-v8) | Explain hidden classes, GC, generators, live bindings |

Extra question sources in this kit: [question-bank/01-javascript.md](../question-bank/01-javascript.md),
[drills/output-prediction.md](../drills/output-prediction.md),
[notes 20 rapid-fire](../notes/20-extras-and-rapid-fire.md#9-rapid-fire-review-answer-in-one-breath).

## 3. How to answer an output question

1. **Read every line once** before predicting anything.
2. **Classify**: hoisting? scope/closure? `this`? coercion? references vs copies? async?
3. **Simulate**: write the variable table or the call stack on paper.
4. **Say the rule** that decides each line.
5. **Give the output**, then mention what would change it (`let` instead of `var`,
   strict mode, arrow instead of function).

## 4. Trivia and output drills (cover the answer first)

### Types and coercion

**Q1.** `typeof typeof 1`
<details><summary>Answer</summary>

`"string"` — `typeof 1` is the string `"number"`, and `typeof` of a string is `"string"`.
</details>

**Q2.** `console.log("5" - 2, "5" + 2, +"", +[], +{}, null + 1, undefined + 1)`
<details><summary>Answer</summary>

`3 "52" 0 0 NaN 1 NaN` — `-` converts to numbers; `+` concatenates if either side is a
string; `+[]` → `+""` → `0`; `+{}` → `+"[object Object]"` → `NaN`; `null` → `0`; `undefined` → `NaN`.
</details>

**Q3.** `console.log(null == 0, null >= 0, null > 0)`
<details><summary>Answer</summary>

`false true false` — `==` has a special rule: `null` only equals `undefined`. Relational
operators convert `null` to `0`, so `0 >= 0` is true.
</details>

**Q4.** `console.log(1 < 2 < 3, 3 > 2 > 1)`
<details><summary>Answer</summary>

`true false` — left to right: `(1 < 2)` → `true` → `true < 3` → `1 < 3` → true;
`(3 > 2)` → `true` → `true > 1` → `1 > 1` → false.
</details>

**Q5.** `console.log([1, 2, 3] == "1,2,3", [] == false, [0] == false, !![])`
<details><summary>Answer</summary>

`true true true true` — arrays convert to strings via `join`; `""` and `"0"` both become `0`;
but any object is truthy, so `!![]` is `true`.
</details>

**Q6.** `console.log(typeof NaN, typeof class {}, typeof null, typeof undeclared)`
<details><summary>Answer</summary>

`"number" "function" "object" "undefined"` — classes are functions; `typeof null` is a
historic bug; `typeof` on an undeclared identifier doesn't throw.
</details>

**Q7.** `let x = (1, 2, 3); console.log(x);`
<details><summary>Answer</summary>

`3` — the comma operator evaluates left to right and returns the last operand.
</details>

### Hoisting, scope and closures

**Q8.**
```js
var x = 1;
function f() {
  console.log(x);
  var x = 2;
}
f();
```
<details><summary>Answer</summary>

`undefined` — the local `var x` is hoisted inside `f` and shadows the outer `x`; it is
`undefined` until its assignment line runs.
</details>

**Q9.**
```js
console.log(typeof foo, typeof bar);
var foo = function () {};
function bar() {}
```
<details><summary>Answer</summary>

`"undefined" "function"` — only the variable `foo` is hoisted (as `undefined`); the function
declaration `bar` is hoisted with its body.
</details>

**Q10.**
```js
let a = 1;
{
  console.log(a);
  let a = 2;
}
```
<details><summary>Answer</summary>

`ReferenceError` — the block's own `a` is hoisted into the block scope but is in the TDZ,
and it shadows the outer `a`.
</details>

**Q11.**
```js
const fn = function named() { return typeof named; };
console.log(fn(), typeof named);
```
<details><summary>Answer</summary>

`"function" "undefined"` — a named function expression's name is visible only inside its
own body.
</details>

**Q12.**
```js
function makeCounter() {
  let count = 0;
  return { inc: () => ++count, get: () => count };
}
const a = makeCounter();
const b = makeCounter();
a.inc(); a.inc(); b.inc();
console.log(a.get(), b.get());
```
<details><summary>Answer</summary>

`2 1` — each call creates a new scope; `a` and `b` close over different `count` variables.
</details>

**Q13.**
```js
for (var i = 0; i < 3; i++) {
  setTimeout(((j) => () => console.log(j))(i));
}
```
<details><summary>Answer</summary>

`0 1 2` — the IIFE captures the current value of `i` as `j` for each timer, the pre-`let` fix.
</details>

### `this`

**Q14.**
```js
'use strict';
const obj = {
  name: 'obj',
  getName() { return this?.name; },
  viaFunction() { return [1].map(function () { return this; })[0]; },
  viaArrow() { return [1].map(() => this.name)[0]; },
};
const { getName } = obj;
console.log(obj.getName(), getName(), obj.viaFunction(), obj.viaArrow());
```
<details><summary>Answer</summary>

`"obj" undefined undefined "obj"` — destructuring loses the implicit binding; a plain
callback gets `undefined` in strict mode; the arrow inherits `viaArrow`'s `this`.
</details>

**Q15.**
```js
function f() { return this.x; }
const g = f.bind({ x: 1 }).bind({ x: 2 });
console.log(g());
```
<details><summary>Answer</summary>

`1` — a bound function's `this` is fixed by the first `bind`; later binds can only add arguments.
</details>

**Q16.** `const Arrow = () => {}; new Arrow();`
<details><summary>Answer</summary>

`TypeError: Arrow is not a constructor` — arrow functions have no `[[Construct]]` and no `prototype`.
</details>

### Objects and prototypes

**Q17.**
```js
function Person() {}
Person.prototype.greet = () => 'hi';
const p = new Person();
Person.prototype = { greet: () => 'hello' };
console.log(p.greet(), new Person().greet());
```
<details><summary>Answer</summary>

`"hi" "hello"` — `p` keeps the prototype object it was linked to at creation; replacing
`Person.prototype` only affects objects created afterwards.
</details>

**Q18.**
```js
const parent = { list: [] };
const c1 = Object.create(parent);
const c2 = Object.create(parent);
c1.list.push(1);
c2.name = 'x';
console.log(c2.list, Object.keys(c2), 'name' in c1);
```
<details><summary>Answer</summary>

`[1] ["name"] false` — `list` lives on the shared prototype, so mutating it through `c1` is
visible from `c2`. Assigning `c2.name` creates an own property on `c2` only.
</details>

**Q19.**
```js
class A {
  static create() { return new this(); }
  who() { return 'A'; }
}
class B extends A {
  who() { return 'B'; }
}
console.log(B.create().who());
```
<details><summary>Answer</summary>

`"B"` — in a static method called as `B.create()`, `this` is `B`.
</details>

**Q20.**
```js
const o = Object.freeze({ nested: { v: 1 } });
o.nested.v = 2;
o.x = 1;              // sloppy mode
console.log(o.nested.v, o.x);
```
<details><summary>Answer</summary>

`2 undefined` — freeze is shallow; adding `x` silently fails in sloppy mode (throws a
`TypeError` in strict mode).
</details>

**Q21.** `console.log(JSON.stringify({ a: undefined, b: () => {}, c: NaN, d: new Date(0), get e() { return 1; } }))`
<details><summary>Answer</summary>

`{"c":null,"d":"1970-01-01T00:00:00.000Z","e":1}` — `undefined` and functions are dropped;
`NaN` becomes `null`; Date uses `toJSON`; getters are evaluated.
</details>

### Arrays, strings, functions

**Q22.** `console.log(['1', '2', '3'].map(parseInt))`
<details><summary>Answer</summary>

`[1, NaN, NaN]` — `map` passes `(value, index)`, so the calls are `parseInt('1', 0)`,
`parseInt('2', 1)`, `parseInt('3', 2)`. Radix 1 is invalid; `'3'` isn't a binary digit.
</details>

**Q23.**
```js
const arr = [5, 1, 10];
const sorted = arr.sort();
console.log(sorted === arr, arr);
```
<details><summary>Answer</summary>

`true [1, 10, 5]` — `sort` mutates and returns the same array; default comparison is by string.
</details>

**Q24.** `console.log(Array(3).map((_, i) => i), Array.from({ length: 3 }, (_, i) => i))`
<details><summary>Answer</summary>

`[ <3 empty items> ] [0, 1, 2]` — `map` skips holes; `Array.from` visits every index.
</details>

**Q25.**
```js
const arr = [1, 2, 3];
delete arr[1];
console.log(arr.length, arr[1], 1 in arr);
```
<details><summary>Answer</summary>

`3 undefined false` — `delete` creates a hole; length is unchanged.
</details>

**Q26.** `console.log(((a, b = 1, ...c) => {}).length)`
<details><summary>Answer</summary>

`1` — `length` counts parameters before the first default or rest parameter.
</details>

**Q27.** `const s = 'abc'; s[0] = 'z'; console.log(s, Object.keys('ab'));`
<details><summary>Answer</summary>

`"abc" ["0", "1"]` — strings are immutable; their indices are enumerable own keys of the wrapper.
</details>

**Q28.** `const g = (function* () { yield 1; return 2; })(); console.log([...g], [...g]);`
<details><summary>Answer</summary>

`[1] []` — spread ignores the `return` value; a generator can be consumed only once.
</details>

**Q29.**
```js
const key = { id: 1 };
const map = new Map([[key, 'a']]);
const obj = { [key]: 'b' };
console.log(map.get({ id: 1 }), map.get(key), Object.keys(obj));
```
<details><summary>Answer</summary>

`undefined "a" ["[object Object]"]` — Map keys compare by identity; object keys are
converted to strings.
</details>

**Q30.**
```js
let a = { n: 1 };
const b = a;
a.x = a = { n: 2 };
console.log(a.x, b.x);
```
<details><summary>Answer</summary>

`undefined { n: 2 }` — the member reference `a.x` is resolved first (to the *old* object),
then `a` is reassigned, then the new object is stored on the old object's `x`.
</details>

Score yourself: 27+/30 with the correct reason → move on. Otherwise re-read the matching
notes section and repeat the misses tomorrow.

## 5. Polyfill tiers

| Tier | Write from memory in < 10 min each | Where |
|---|---|---|
| **1 — must** | `map`, `filter`, `reduce`, `forEach`, `flat`, `call`, `apply`, `bind`, `debounce`, `throttle`, `Promise.all` | [notes 11](../notes/11-polyfills-and-utilities.md), [notes 07 §9](../notes/07-functions-and-functional-programming.md#9-memoization-debounce-and-throttle) |
| **2 — common** | `deepClone`, `deepEqual`, `curry`, `compose`/`pipe`, `memoize`, `once`, `Object.create`, `new`, `instanceof`, `EventEmitter`, `get`/path access, `flattenObject` | [notes 11](../notes/11-polyfills-and-utilities.md), [notes 08 §2, §5](../notes/08-prototypes-classes-and-oop.md#2-what-new-does) |
| **3 — differentiators** | `JSON.stringify`, `classNames`, `includes` with SameValueZero, `Promise.allSettled/race/any`, LRU cache, `setInterval` via `setTimeout` | Below + [notes 11](../notes/11-polyfills-and-utilities.md) |

Practice file: write in [drills/polyfills.js](../drills/polyfills.js) and run
`node polyfills.js` from `drills/` (see [run-drills.md](../drills/run-drills.md)).

### The polyfill interview procedure

1. **Clarify the contract**: native-identical or simplified? Mutate input? Async?
2. **Write the signature and a usage example** first.
3. **List edge cases aloud** (empty input, holes, `thisArg`, non-function callback,
   `NaN`, cycles, errors).
4. **Implement** the straightforward path, then add edge cases.
5. **Test aloud** with 3–5 cases, including one edge case.
6. **State complexity** and what you simplified.

### Tier 3 implementations

`define` is the safe installer from [notes 11 §1](../notes/11-polyfills-and-utilities.md#1-what-a-polyfill-is-and-isnt).

```js
// includes uses SameValueZero: finds NaN, treats +0 and -0 as equal
define(Array.prototype, 'myIncludes', function (search, fromIndex = 0) {
  const list = Object(this);
  const length = list.length >>> 0;
  let i = fromIndex >= 0 ? fromIndex : Math.max(length + fromIndex, 0);
  for (; i < length; i++) {
    const value = list[i];
    if (value === search || (Number.isNaN(value) && Number.isNaN(search))) return true;
  }
  return false;
});
```

```js
// classNames('btn', { active: true, disabled: false }, ['lg', null]) → "btn active lg"
function classNames(...args) {
  const classes = [];
  for (const arg of args) {
    if (!arg) continue;
    if (typeof arg === 'string' || typeof arg === 'number') {
      classes.push(arg);
    } else if (Array.isArray(arg)) {
      const inner = classNames(...arg);
      if (inner) classes.push(inner);
    } else if (typeof arg === 'object') {
      for (const [name, enabled] of Object.entries(arg)) if (enabled) classes.push(name);
    }
  }
  return classes.join(' ');
}
```

```js
// Simplified JSON.stringify (no replacer/indent)
const ESCAPES = { '"': '\\"', '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\b': '\\b', '\f': '\\f' };
const quote = str =>
  `"${str.replace(/["\\\u0000-\u001f]/g, ch =>
    ESCAPES[ch] ?? `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)}"`;

function stringify(value, stack = new Set()) {
  if (value !== null && typeof value === 'object' && typeof value.toJSON === 'function') {
    value = value.toJSON();                              // Date → ISO string
  }
  if (value === null) return 'null';
  switch (typeof value) {
    case 'string': return quote(value);
    case 'number': return Number.isFinite(value) ? String(value) : 'null';
    case 'boolean': return String(value);
    case 'bigint': throw new TypeError('Do not know how to serialize a BigInt');
    case 'undefined':
    case 'function':
    case 'symbol': return undefined;                     // omitted in objects, null in arrays
  }
  if (stack.has(value)) throw new TypeError('Converting circular structure to JSON');
  stack.add(value);
  let result;
  if (Array.isArray(value)) {
    result = `[${Array.from(value, item => stringify(item, stack) ?? 'null').join(',')}]`;
  } else {
    const parts = [];
    for (const key of Object.keys(value)) {
      const serialized = stringify(value[key], stack);
      if (serialized !== undefined) parts.push(`${quote(key)}:${serialized}`);
    }
    result = `{${parts.join(',')}}`;
  }
  stack.delete(value);                                   // same object may appear twice without a cycle
  return result;
}

stringify({ a: [1, undefined, () => {}], b: 'x"y', c: new Date(0), d: undefined });
// '{"a":[1,null,null],"b":"x\\"y","c":"1970-01-01T00:00:00.000Z"}'
```

### Testing your polyfills quickly

```js
const assert = require('node:assert/strict');

assert.deepEqual([1, 2, 3].myMap(x => x * 2), [2, 4, 6]);
assert.deepEqual([1, 2, 3].myReduce((s, x) => s + x), 6);
assert.throws(() => [].myReduce((s, x) => s + x), TypeError);
assert.equal([NaN].myIncludes(NaN), true);
assert.equal(stringify({ a: 1 }), JSON.stringify({ a: 1 }));
console.log('all passed');
```

Compare your output with the native method for every case: `assert.deepEqual(mine, native)`.

## 6. Concept explanations to rehearse (60 seconds each)

Use the shape **definition → example → real use → pitfall**.

1. Closures
2. Hoisting and the TDZ
3. The four `this` rules + arrows
4. Prototype chain and `new`
5. `==` vs `===` and coercion
6. Shallow vs deep copy (`structuredClone` limits)
7. `call` / `apply` / `bind`
8. Debounce vs throttle
9. Map vs Object, WeakMap use case
10. Generators and iterators
11. ES modules vs CommonJS
12. How V8 optimizes code (hidden classes, inline caches, deopt)
13. Garbage collection and memory leaks in SPAs
14. Pure functions and immutability
15. Classes vs constructor functions; `#private`

## 7. Common mistakes that lose points

- Guessing outputs without naming the rule.
- Using arrow functions for prototype methods in polyfills (breaks `this`).
- Forgetting `thisArg`, holes, or the "no initial value" case in `reduce`.
- `bind` that ignores partial arguments or `new`.
- `deepClone` without cycle handling, or treating arrays as plain objects.
- Saying "JS passes objects by reference" without the nuance (pass by sharing).
- Mixing up `prototype` and `[[Prototype]]`.

## 8. Exit gate — move to stage 3 when all are true

- [ ] 27/30 trivia above with the correct reason, on a cold attempt.
- [ ] 20/24 in [drills/output-prediction.md](../drills/output-prediction.md), each with the correct reason.
- [ ] All Tier 1 polyfills written from memory, each passing your own asserts.
- [ ] At least 8 of 12 Tier 2 utilities written from memory.
- [ ] 10 of the 15 concept explanations recorded under 60 seconds each without notes.
- [ ] I can explain *why* `['1','2','3'].map(parseInt)` and Q30 behave as they do.

Previous: [Stage 1](stage-1-url-to-pixels.md) · Next: [Stage 3 — Async implementations](stage-3-async-implementations.md)
