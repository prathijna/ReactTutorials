# Output Prediction Drills

One per day. Write your answer down **before** running it.

**Assumptions:** run each JavaScript snippet independently in a modern browser,
without other scheduled work. Exact console formatting/error wording can vary;
predict values and ordering. React snippets are independent component excerpts
with hooks imported, a `createRoot` client root, and production behavior (no
development StrictMode checks) unless specified. Assume handlers run once and
components remain mounted. Do not infer exact render counts or paint timing
unless the question supplies enough context.

---

### 1. Microtask vs macrotask

```js
console.log(1);
setTimeout(() => console.log(2));
Promise.resolve().then(() => console.log(3));
console.log(4);
```
<details><summary>Answer</summary>`1 4 3 2` — sync first, then microtasks, then macrotasks.</details>

---

### 2. Await ordering

```js
async function a() { console.log('a1'); await b(); console.log('a2'); }
async function b() { console.log('b1'); }
console.log('start');
a();
Promise.resolve().then(() => console.log('p'));
console.log('end');
```
<details><summary>Answer</summary>`start a1 b1 end a2 p`. `b()` runs synchronously and returns an already fulfilled promise. `await` queues `a`'s continuation before the later `.then` reaction for `p`; both wait until synchronous code finishes.</details>

---

### 3. var in a loop

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i), 0);
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j), 0);
```
<details><summary>Answer</summary>`3 3 3 0 1 2`</details>

---

### 4. this binding

```js
'use strict';
function makeObject() {
  return {
    name: 'obj',
    regular() { return this?.name; },
    arrow: () => this.name,
  };
}
const obj = makeObject.call({ name: 'outer' });
const r = obj.regular;
console.log(obj.regular(), r(), obj.arrow());
```
<details><summary>Answer</summary>`obj undefined outer`. The method call supplies `obj`; the strict detached call supplies `undefined`; the arrow retains `makeObject`'s `this`. `obj.arrow.call({ name: 'other' })` still returns `outer`. Top-level `globalThis.name` is deliberately avoided: browser `window.name` can be an empty string or a previously set value.</details>

---

### 5. Hoisting / TDZ

```js
console.log(typeof x, typeof y);
var x = 1;
let y = 2;
```
<details><summary>Answer</summary>A `ReferenceError` occurs while evaluating `typeof y`, so this `console.log` prints nothing. `typeof x` evaluates to `'undefined'`, but all arguments must be evaluated before the call. `typeof` does not protect against the TDZ.</details>

---

### 6. Object key coercion

```js
const o = {};
o[1] = 'a';
o['1'] = 'b';
o[true] = 'c';
console.log(Object.keys(o), o[1]);
```
<details><summary>Answer</summary>`['1', 'true']` and `'b'`. Here numeric/boolean keys become strings; symbol keys remain symbols and are not included in `Object.keys`.</details>

---

### 7. Array holes

```js
console.log([1, , 3].map(x => x * 2));
console.log(Array(3).fill(0).map((_, i) => i));
```
<details><summary>Answer</summary>An array of length 3 containing `2`, a hole, and `6`; then `[0, 1, 2]`. `map` skips absent indices and preserves holes. Console hole notation is engine-specific; a hole is not an explicit `undefined` property.</details>

---

### 8. Closure counter

```js
function counter() { let n = 0; return { inc: () => ++n, get: () => n }; }
const a = counter(), b = counter();
a.inc(); a.inc(); b.inc();
console.log(a.get(), b.get());
```
<details><summary>Answer</summary>`2 1` — separate closures.</details>

---

### 9. React: stale closure

```jsx
function Counter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>{n}</p>;
}
```
<details><summary>Answer</summary>The displayed value starts at 0, becomes 1 after the first tick, and stays 1. The interval continues to run but always requests `0 + 1`; it captured the initial render's `n`. Fix: `setN(prev => prev + 1)`.</details>

---

### 10. React: batching

```jsx
const [n, setN] = useState(0);
const onClick = () => { setN(n + 1); setN(n + 1); console.log(n); };
```
<details><summary>Answer</summary>On the first click it logs `0`; the next committed value is `1`. Both setters read the same render snapshot and queue replacement with `1`. Two `setN(prev => prev + 1)` calls instead produce `2`, but the log still reads `0`. React event-handler batching existed before React 18; this example alone does not demonstrate its expanded automatic batching.</details>

---

### 11. React: index keys and uncontrolled inputs

Initially `items` is `[{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]`.
No typing occurs. Remove the first item without otherwise remounting the list.

```jsx
{items.map((item, i) => <input key={i} defaultValue={item.name} />)}
```
<details><summary>Answer</summary>The remaining input still displays `A`, although it represents item `b`. React reuses the DOM input at key `0`; changing `defaultValue` does not set the uncontrolled input's current value. Use `key={item.id}`. A custom `Input` could behave differently, hence the explicit native input here.</details>

---

### 12. Effect dependency object

```jsx
useEffect(() => { fetchData(filters); }, [filters]);
// parent: <Child filters={{ status: 'open' }} />
```
<details><summary>Answer</summary>The effect runs initially and again whenever a parent render supplies a new `filters` object (`Object.is` sees a different reference). This is not inherently an infinite loop: that requires the effect's updates to cause further commits with changed dependencies. Prefer primitive dependencies and construct the request object inside the effect, or stabilize the parent's object when appropriate. Include other reactive dependencies such as `fetchData` if supplied as a prop.</details>

---

### 13. Promise chaining

```js
Promise.resolve(1)
  .then(v => { throw new Error('x'); })
  .then(v => console.log('then', v))
  .catch(e => console.log('catch', e.message))
  .then(v => console.log('final', v));
```
<details><summary>Answer</summary>`catch x`, then `final undefined`. The first handler throws, so the next fulfilment handler is skipped. The catch handler logs and returns `undefined`, fulfilling the next promise with that value. A catch that throws or returns a rejected promise would keep the chain rejected.</details>

---

### 14. forEach + async

```js
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function run() {
  [1, 2, 3].forEach(async n => { await delay(100); console.log(n); });
  console.log('done');
}
run();
```
<details><summary>Answer</summary>`done`, then `1 2 3` as these same-delay browser timers run in registration order. `run()` resolves before the delayed logs; `forEach` ignores callback promises. Use `for...of` with `await` for sequential work or await `Promise.all(map(...))` for concurrent work. Rejections are not silently handled by `forEach`.</details>

---

### 15. Spread vs reference

```js
const a = { x: { y: 1 } };
const b = { ...a };
b.x.y = 2;
console.log(a.x.y);
```
<details><summary>Answer</summary>`2` — spread is shallow.</details>

---

### 16. Equality

```js
console.log(0.1 + 0.2 === 0.3, [] == false, null == 0, NaN === NaN, [] + {});
```
<details><summary>Answer</summary>`false true false false "[object Object]"`</details>

---

### 17. setTimeout inside a long task

```js
setTimeout(() => console.log('timeout'), 0);
const end = Date.now() + 500;
while (Date.now() < end) {}
console.log('sync done');
```
<details><summary>Answer</summary>`sync done` then `timeout` — the callback can't run until the stack clears; this is exactly what a long task does to INP.</details>

---

### 18. Event delegation order

```html
<div id="outer"><button id="inner">click</button></div>
```
```js
const outer = document.getElementById('outer');
const inner = document.getElementById('inner');
outer.addEventListener('click', () => console.log('outer bubble'));
outer.addEventListener('click', () => console.log('outer capture'), true);
inner.addEventListener('click', () => console.log('inner'));
inner.click();
```
<details><summary>Answer</summary>`outer capture`, `inner`, `outer bubble`. Run the script after the HTML exists. Explicit lookups avoid reliance on browser ID-to-global behavior; no handler stops propagation here.</details>

---

### 19. React: derived state

```jsx
const [full, setFull] = useState('');
useEffect(() => setFull(`${first} ${last}`), [first, last]);
```
<details><summary>Answer</summary>On the initial render `full` is empty; after commit the effect requests the combined string. If that differs, it causes an unnecessary update. Compute it during render instead: <code>const full = `${first} ${last}`;</code>. Whether the empty value is painted is not guaranteed by passive-effect timing.</details>

---

### 20. Generator

```js
function* g() { const x = yield 1; console.log('got', x); yield x * 2; }
const it = g();
console.log(it.next().value);
console.log(it.next(10).value);
```
<details><summary>Answer</summary>`1`, then `got 10`, then `20`.</details>

---

### 21. Promise executor vs reaction

```js
console.log('start');
new Promise(resolve => {
  console.log('executor');
  resolve('value');
}).then(console.log);
console.log('end');
```
<details><summary>Answer</summary>`start executor end value`. The executor runs synchronously; resolving the promise does not run its reaction inline.</details>

---

### 22. allSettled vs race

```js
const inputs = [Promise.reject('bad'), Promise.resolve('ok')];
Promise.allSettled(inputs).then(results => console.log('settled', results));
Promise.race(inputs).then(
  value => console.log('race value', value),
  reason => console.log('race error', reason),
);
```
<details><summary>Answer</summary>First `settled` with <code>[{ status: 'rejected', reason: 'bad' }, { status: 'fulfilled', value: 'ok' }]</code>, then `race error bad`. Here all inputs are already settled: their reactions are queued in registration order, and `allSettled` is registered first. Results preserve input order. `race` rejects because the first queued input reaction is the rejection; it does not mean "first success". Both APIs attach rejection handlers synchronously in this snippet.</details>

---

### 23. React 18 automatic batching in a timer

```jsx
const [n, setN] = useState(0);
const onClick = () => {
  setTimeout(() => {
    setN(c => c + 1);
    setN(c => c + 1);
    console.log(n);
  }, 0);
};
```
<details><summary>Answer</summary>For the first click, the timer logs `0` from its closure. With `createRoot`, both timer updates are batched and the resulting state is `2`. A React 18 legacy root does not provide the expanded timer batching, although the final value is still `2`. Do not equate component-function invocation counts with committed DOM updates.</details>

---

### 24. React-Redux selector results

```jsx
const a = useSelector(s => s.orders);
const b = useSelector(s => ({ orders: s.orders }));
```
<details><summary>Answer</summary>Assume default equality and an unrelated dispatch that changes root state but preserves `s.orders`. The first selection is equal and does not request a render; the second returns a fresh object and does. If both hooks are in the same component, that component updates because of the second. Both inline selector functions are recreated when the component renders; that is distinct from comparing their selected results. Use separate primitive/reference selections, a memoized selector or React-Redux's `shallowEqual` as appropriate.</details>
