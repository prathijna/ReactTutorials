# JavaScript questions from real interview experiences

Back to the [index](README.md).

**How to read this page**

- `[+N]` in front of a question means the topic showed up N more times in the
  interview experiences you collected. More repeats means higher priority.
- **Say this** is a short answer you can speak in the interview.
- Every `js` block runs as it is in the browser console or with `node`. The value after
  `//` is what that line produces.
- **Tricky follow-ups** are what interviewers usually ask next.

For slower explanations of the same topics, see
[JavaScript basics from scratch](../notes/00-javascript-basics-from-scratch.md).

| # | Question | Repeats |
|---|---|---|
| J1 | Find a specific object in an array | |
| J2 | Single-threaded but asynchronous: call stack and event loop | +11 |
| J3 | Promises vs async/await | +6 |
| J4 | `Promise.all` vs `Promise.allSettled` | +5 |
| J5 | Closures | +4 |
| J6 | `this` | +2 |
| J7 | Debounce vs throttle | +7 |
| J8 | Why `map()` provides an index | |

---

### J1. How do you find a specific object in an array?

**Say this:** "I use `find` with a test function. It returns the first matching object, or
`undefined` if nothing matches. If I need the position I use `findIndex`, if I need all
matches I use `filter`, and if I only need yes or no I use `some`. `includes` and
`indexOf` do not work for objects by content, because objects are compared by reference.
If I look up by id many times, I build a `Map` once so each lookup is O(1) instead of
O(n)."

```js
const players = [
  { id: 1, name: 'Anu', chips: 500 },
  { id: 2, name: 'Ravi', chips: 1200 },
  { id: 3, name: 'Annu', chips: 800 },
];

players.find(p => p.id === 2);                           // { id: 2, name: 'Ravi', chips: 1200 }
players.find(p => p.id === 99);                          // undefined
players.findIndex(p => p.name === 'Annu');               // 2
players.findLast(p => p.name.startsWith('An')).name;     // 'Annu'
players.filter(p => p.chips > 600).map(p => p.name);     // ['Ravi', 'Annu']
players.some(p => p.chips > 1000);                       // true
players.includes({ id: 1, name: 'Anu', chips: 500 });    // false   (different object, same content)

players.find(p => p.id === 99)?.name ?? 'Unknown';       // 'Unknown'   (safe when nothing is found)

const byId = new Map(players.map(p => [p.id, p]));       // build once
byId.get(3).name;                                        // 'Annu'      (O(1) lookup)
```

**Tricky follow-ups**

- **What if nothing matches?** `find` returns `undefined`, so `players.find(...).name`
  throws a TypeError. Use `?.` or check first.
- **`find` returns a reference, not a copy.** Changing the result changes the object
  inside the array. In React state that is a mutation bug.

```js
const players = [{ id: 1, chips: 500 }, { id: 2, chips: 1200 }];
const found = players.find(p => p.id === 1);
found.chips = 0;                       // mutates the object inside the array
players[0].chips;                      // 0

const updated = players.map(p => (p.id === 2 ? { ...p, chips: 999 } : p));   // immutable update
updated[1].chips;                      // 999
players[1].chips;                      // 1200   (original untouched)
```

- **Falsy matches.** `[0, 1].find(n => n === 0)` returns `0`. Checking `if (result)` wrongly
  says "not found". Compare with `undefined` instead.
- **Search inside nested arrays.** Flatten first:
  `teams.flatMap(team => team.players).find(p => p.id === 7)`.
- **Find by several conditions.** `players.find(p => p.name === 'Anu' && p.chips > 100)`.
- **Performance.** `find` stops at the first match. `filter(...)[0]` scans the whole array.

---

### [+11] J2. How does JavaScript handle async work if it is single-threaded? Explain the call stack and event loop

Asked as: "How does JavaScript handle asynchronous operations despite being
single-threaded?", "Explain the JavaScript Event Loop", "call stack".

**Say this:** "JavaScript has one call stack, so it runs one piece of code at a time.
Slow work such as timers, network requests and DOM events is handled by the browser
outside that thread. When the work finishes, the browser puts my callback in a queue. The
event loop waits until the call stack is empty, then runs all microtasks, which are
promise callbacks and code after `await`. After that the browser may render, and then it
takes one macrotask, such as a `setTimeout` callback or a click handler, and repeats. So
JavaScript itself is single-threaded, but the environment around it is not."

The pieces:

| Piece | What it is |
|---|---|
| Call stack | Functions currently running. A call pushes a frame, a return pops it. |
| Web APIs | Browser features that do the waiting: timers, `fetch`, DOM events. |
| Microtask queue | Promise `.then`/`.catch`/`.finally`, code after `await`, `queueMicrotask`. |
| Macrotask queue | `setTimeout`, `setInterval`, UI events, network callbacks. |
| Event loop | Stack empty → drain all microtasks → maybe render → one macrotask → repeat. |

```js
console.log('1');
setTimeout(() => console.log('2 timeout'), 0);
Promise.resolve()
  .then(() => console.log('3 micro'))
  .then(() => console.log('4 micro'));
queueMicrotask(() => console.log('5 micro'));
(async () => {
  console.log('6 async start');     // runs synchronously up to the first await
  await null;
  console.log('7 after await');     // the rest is a microtask
})();
console.log('8');
// Order: 1, 6 async start, 8, 3 micro, 5 micro, 7 after await, 4 micro, 2 timeout
```

Why: the synchronous lines run first (1, 6, 8). Then the microtasks run in the order they
were queued (3, 5, 7). Running 3 queues 4, which still runs before any timer. The timer
callback (2) is a macrotask, so it comes last.

A long synchronous loop blocks everything, including timers and rendering:

```js
const start = Date.now();
setTimeout(() => {
  const waited = Date.now() - start;
  console.log(waited >= 50 ? 'timer had to wait 50ms or more' : 'timer ran on time');
}, 0);
while (Date.now() - start < 50) {}   // blocks the only thread for 50ms
// timer had to wait 50ms or more
```

**Tricky follow-ups**

- **Is `setTimeout(fn, 0)` immediate?** No. The delay is a minimum. The callback runs
  after the current code and all microtasks have finished.
- **Does the promise executor run asynchronously?** No. Only `.then` callbacks are async.

```js
console.log('A');
new Promise(resolve => {
  console.log('B');                  // the executor runs synchronously
  resolve();
}).then(() => console.log('D'));
console.log('C');
// Order: A, B, C, D
```

- **Can microtasks freeze the page?** Yes. A promise chain that keeps queueing more
  microtasks never lets the browser render or run timers.
- **What happens when the stack gets too deep?** `RangeError: Maximum call stack size
  exceeded`, usually from recursion without a stopping condition.
- **How do you run heavy calculations without freezing the UI?** Move them to a Web
  Worker, or split the work into chunks and yield between them.
- **Node.js difference.** `process.nextTick` callbacks run before promise microtasks.

More puzzles: [event loop notes](../notes/04-event-loop-and-scheduling.md) and
[output prediction drills](../drills/output-prediction.md).

---

### [+6] J3. Promises vs async/await: how do they work?

**Say this:** "A promise is an object that represents a value that will arrive later. It
starts as pending, then becomes fulfilled with a value or rejected with an error, and it
never changes after that. I react to it with `.then`, `.catch` and `.finally`.
`async`/`await` is cleaner syntax over the same promises. An `async` function always
returns a promise. `await` pauses only that function until the promise settles, then gives
me the value or throws the error, so I handle errors with `try`/`catch`. I use `await` for
steps that depend on each other and `Promise.all` when the calls are independent."

```js
const getPlayer = id =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) resolve({ id, name: 'Anu' });
      else reject(new Error('Player not found'));
    }, 10);
  });

// Style 1: promise chain
getPlayer(1)
  .then(player => player.name)                              // return value goes to the next then
  .then(name => console.log('then:', name))                 // then: Anu
  .catch(error => console.log('catch:', error.message))     // any failure above lands here
  .finally(() => console.log('finally: hide spinner'));     // runs in both cases

// Style 2: async/await
async function showPlayer(id) {
  try {
    const player = await getPlayer(id);
    console.log('await:', player.name);
  } catch (error) {
    console.log('await error:', error.message);
  }
}
showPlayer(1);     // await: Anu
showPlayer(-1);    // await error: Player not found
```

| | Promise chain | async/await |
|---|---|---|
| Error handling | `.catch()` | `try`/`catch` |
| Reads like | A pipeline of callbacks | Normal top-to-bottom code |
| Conditions and loops | Awkward | Natural |
| Running in parallel | `Promise.all([...])` | `await Promise.all([...])` |

**Tricky follow-ups**

- **What does an async function return?** Always a promise, even if you return a plain
  value.

```js
async function getNumber() {
  return 1;
}
getNumber() instanceof Promise;                 // true
getNumber().then(value => console.log(value));  // logs 1
```

- **`forEach` does not wait for `await`.** Use `for...of` for one-by-one, or
  `Promise.all` with `map` for parallel.

```js
const wait = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));

async function withForEach() {
  const out = [];
  [1, 2].forEach(async n => out.push(await wait(10, n)));
  return out.length;                 // returns before the awaits finish
}
async function withForOf() {
  const out = [];
  for (const n of [1, 2]) out.push(await wait(10, n));
  return out.length;
}
withForEach().then(count => console.log('forEach collected', count));   // forEach collected 0
withForOf().then(count => console.log('for...of collected', count));    // for...of collected 2
```

- **Sequential by accident.** Two `await`s in a row run one after the other. If the calls
  are independent, start both and wait together (see J4).
- **Forgetting `await`.** `const user = getUser(); user.name` gives `undefined`, because
  `user` is a promise.
- **`.catch` recovers the chain.** After a `.catch` that returns a value, the next
  `.then` runs normally.

```js
Promise.reject(new Error('boom'))
  .catch(() => 'recovered')
  .then(value => console.log(value));   // recovered
```

- **Errors thrown inside `.then`** turn into a rejection and go to the next `.catch`.
- **Unhandled rejection.** A rejected promise with no `.catch` and no `try`/`catch`
  shows an "Uncaught (in promise)" error. In Node it can crash the process.
- **Does `await` block the thread?** No. It pauses only its own function. Other code
  keeps running.

---

### [+5] J4. When do you use `Promise.all()` and when `Promise.allSettled()`?

Asked as: "when to use Promise.all() or Promise.allSettled()", "How do you load several
API calls without creating a waterfall?"

**Say this:** "Both run promises in parallel. `Promise.all` is all-or-nothing: it gives me
an array of results in the same order as the input, but it rejects as soon as any one
fails. I use it when the screen needs every result. `Promise.allSettled` never rejects.
It waits for all of them and tells me the status of each, so I use it when the calls are
independent, for example dashboard widgets where one failed widget should not break the
others."

```js
const ok = (value, ms) => new Promise(resolve => setTimeout(() => resolve(value), ms));
const fail = (message, ms) => new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms));

Promise.all([ok('players', 20), ok('tables', 10)])
  .then(result => console.log('all:', result));
// all: ['players', 'tables']   (input order, not finishing order)

Promise.all([ok('players', 20), fail('tables API down', 10)])
  .catch(error => console.log('all failed:', error.message));
// all failed: tables API down   (the players result is thrown away)

Promise.allSettled([ok('players', 20), fail('tables API down', 10)])
  .then(results => console.log('allSettled:', results.map(r => r.status)));
// allSettled: ['fulfilled', 'rejected']

const timeout = ms => new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out')), ms));
Promise.race([ok('slow data', 50), timeout(30)])
  .catch(error => console.log('race:', error.message));
// race: Timed out   (first to settle wins: a simple request timeout)

Promise.any([fail('mirror 1 down', 10), ok('mirror 2', 20)])
  .then(value => console.log('any:', value));
// any: mirror 2   (first success wins, failures are ignored)
```

| Method | Resolves when | Rejects when | Use for |
|---|---|---|---|
| `Promise.all` | All succeed | Any one fails | Data that is needed together |
| `Promise.allSettled` | All finish | Never | Independent calls, partial results |
| `Promise.race` | The first one settles | The first one to settle fails | Timeouts |
| `Promise.any` | The first one succeeds | All fail | Fastest of several sources |

Each `allSettled` item is `{ status: 'fulfilled', value }` or
`{ status: 'rejected', reason }`.

**Waterfall vs parallel**

```js
const wait = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));

async function waterfall() {
  const started = Date.now();
  await wait(30, 'players');          // waits 30ms
  await wait(30, 'tables');           // then another 30ms
  return Date.now() - started >= 55 ? 'about 60ms' : 'about 30ms';
}
async function parallel() {
  const started = Date.now();
  await Promise.all([wait(30, 'players'), wait(30, 'tables')]);   // both start together
  return Date.now() - started >= 55 ? 'about 60ms' : 'about 30ms';
}
waterfall().then(time => console.log('waterfall:', time));   // waterfall: about 60ms
parallel().then(time => console.log('parallel:', time));     // parallel: about 30ms
```

**Tricky follow-ups**

- **Does `Promise.all` cancel the other requests when one fails?** No. They keep running
  and their results are ignored. To really cancel, pass an `AbortController` signal.
- **`Promise.all([])`** resolves immediately with `[]`.
- **Plain values are allowed.** `Promise.all([1, Promise.resolve(2)])` gives `[1, 2]`.
- **`Promise.any` when all fail** rejects with an `AggregateError` whose `errors` array
  holds every reason.
- **How do you run 100 requests but only 5 at a time?** Use a small pool of workers.

```js
async function runWithLimit(tasks, limit) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < tasks.length) {
      const index = next++;                       // claim a task
      results[index] = await tasks[index]();      // keep results in input order
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

let running = 0;
let maxRunning = 0;
const makeTask = n => async () => {
  running++;
  maxRunning = Math.max(maxRunning, running);
  await new Promise(resolve => setTimeout(resolve, 10));
  running--;
  return n * 2;
};
runWithLimit([1, 2, 3, 4, 5].map(makeTask), 2)
  .then(results => console.log(results, 'max at once:', maxRunning));
// [2, 4, 6, 8, 10] max at once: 2
```

---

### [+4] J5. What is a closure?

**Say this:** "A closure is a function that remembers the variables from the scope where
it was created, even after that outer function has returned. It keeps a link to the
variable itself, not a copy of its value. I use closures for private state, for function
factories, and they are the reason `debounce`, `once`, `memoize` and React hooks work."

```js
function createCounter() {
  let count = 0;                       // private: only the returned functions can reach it
  return {
    increment: () => ++count,
    reset: () => { count = 0; },
  };
}
const counter = createCounter();
counter.increment();   // 1
counter.increment();   // 2
counter.count;         // undefined   (not reachable from outside)

function once(fn) {
  let called = false;
  let result;
  return (...args) => {
    if (!called) {
      called = true;
      result = fn(...args);
    }
    return result;
  };
}
let setups = 0;
const init = once(() => ++setups);
init();                // 1
init();                // 1   (the original function did not run again)
setups;                // 1
```

**Tricky follow-ups**

- **The loop puzzle.** `var` shares one variable across the loop, `let` creates a new one
  per iteration.

```js
const withVar = [];
for (var i = 0; i < 3; i++) withVar.push(() => i);
withVar.map(fn => fn());   // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) withLet.push(() => j);
withLet.map(fn => fn());   // [0, 1, 2]
```

- **Stale closure in React.** A callback created in an old render keeps that render's
  values.

```jsx
useEffect(() => {
  const id = setInterval(() => setCount(count + 1), 1000);   // count is frozen at its first value
  return () => clearInterval(id);
}, []);
// Fix: setCount(c => c + 1), which does not read count from the closure.
```

- **Can closures leak memory?** Yes. As long as the inner function is reachable, such as
  an event listener or timer you never removed, everything it closes over stays in memory.
- **Fix the `var` loop without `let`.** Wrap the body in an IIFE that takes `i` as a
  parameter, so each iteration gets its own copy.

---

### [+2] J6. How does `this` work?

**Say this:** "`this` is decided by how a function is called, not where it is written.
Called as `obj.method()`, `this` is the object before the dot. Called as a plain function,
it is `undefined` in strict mode. With `new`, it is the new object. `call`, `apply` and
`bind` set it explicitly. Arrow functions have no `this` of their own and use the one
from the surrounding code, which is why they are good for callbacks."

```js
const player = {
  name: 'Anu',
  chips: 500,
  getChips() {
    return this?.chips;
  },
  getChipsLater() {
    return new Promise(resolve => setTimeout(() => resolve(this.chips), 10));   // arrow keeps this = player
  },
};

player.getChips();                              // 500
const detached = player.getChips;               // copied without its object
detached();                                     // undefined   (this is no longer player)
detached.call(player);                          // 500
detached.apply({ chips: 42 });                  // 42
const bound = detached.bind(player);
bound();                                        // 500
player.getChipsLater().then(chips => console.log('later:', chips));   // later: 500
```

`call` passes arguments one by one, `apply` passes them as an array, and `bind` returns
a new function to call later.

**Tricky follow-ups**

- **Passing a method as a callback loses `this`.** `setTimeout(player.getChips, 100)` and
  `onClick={this.handleClick}` in a class component both call the function without its
  object. Fix with `bind`, an arrow wrapper, or a class field arrow function.
- **Arrow function as an object method** does not get the object as `this`.
- **A bound function cannot be re-bound.** The first `bind` wins.

```js
function who() {
  return this.name;
}
const first = who.bind({ name: 'first' });
const second = first.bind({ name: 'second' });
second();                                // 'first'
```

- **Priority order:** `new` beats `bind`, `bind` beats `obj.method()`, and that beats a
  plain call.
- **`this` in a DOM event handler** written as a regular function is the element the
  listener is attached to. In an arrow function it is not.

---

### [+7] J7. Debounce vs throttle

Asked as: "debouncing/throttling", "How do you prevent unnecessary API calls while typing
in a search box?", "Debounce or useDeferredValue: how do you decide?"

**Say this:** "Both limit how often a function runs. Debounce waits until the events stop
for a set time and then runs once, so I use it for a search box, autosave, or
resize-end. Throttle runs at most once per interval while the events keep coming, so I
use it for scroll, mouse move or a button that is clicked repeatedly. Debounce answers
'run after the user stops', throttle answers 'run regularly while the user continues'."

```js
function debounce(fn, delay) {
  let timer;
  function debounced(...args) {
    clearTimeout(timer);                                    // cancel the previous pending call
    timer = setTimeout(() => fn.apply(this, args), delay);  // schedule a new one
  }
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

function throttle(fn, interval) {
  let lastRun = 0;
  return function throttled(...args) {
    const now = Date.now();
    if (now - lastRun >= interval) {                        // enough time has passed
      lastRun = now;
      fn.apply(this, args);
    }
  };
}

const log = [];
const search = debounce(text => log.push(`search:${text}`), 30);
search('a');
search('an');
search('anu');                         // three quick keystrokes: only the last one runs

const onScroll = throttle(position => log.push(`scroll:${position}`), 30);
onScroll(1);
onScroll(2);
onScroll(3);                           // three quick events: only the first one runs

setTimeout(() => console.log(log), 60);   // ['scroll:1', 'search:anu']
```

| | Debounce | Throttle |
|---|---|---|
| Runs | Once, after the events stop | At most once per interval |
| While events keep firing | Never runs | Keeps running at a steady rate |
| Typical use | Search input, autosave, validation | Scroll, resize, drag, rapid clicks |

**Tricky follow-ups**

- **Debounce in React.** If you create the debounced function inside the component body,
  every render creates a new one with a new timer, so nothing is debounced. Keep it
  stable with `useMemo` or `useRef`, or debounce the value in a `useEffect`. Cancel the
  timer on unmount.
- **Debounce does not fix out-of-order responses.** Two requests can still be in flight
  and the older one can arrive last. You also need to cancel or ignore the stale one. See
  [A4 in the API page](03-react-api-and-auth.md).
- **Leading vs trailing.** This debounce is trailing (runs at the end). A leading debounce
  runs on the first event and ignores the rest, which suits a "Pay" button.
- **This throttle drops the last event.** A production version adds a trailing call so the
  final scroll position is not lost. See the full version in
  [coding questions](04-coding-questions.md).
- **Why `fn.apply(this, args)`?** So the wrapped function keeps its `this` and all of its
  arguments.
- **Debounce vs `useDeferredValue`.** Debounce delays work by a fixed time and reduces
  network calls. `useDeferredValue` has no fixed delay and only makes rendering less
  urgent. See [R12 in the React page](02-react-hooks-state-performance.md).

---

### J8. Why does `map()` provide an index, and when should you use it?

**Say this:** "The `map` callback receives three arguments: the item, its index, and the
whole array. The index is useful when the output depends on position, such as numbering
rows, comparing with the previous item, or alternating row styles. In React I avoid using
that index as the `key` when the list can be reordered, filtered, or have items inserted
or removed, because React then matches state to the wrong row. For those lists I use a
stable id."

```js
const names = ['Anu', 'Ravi', 'Annu'];
names.map((name, index) => `${index + 1}. ${name}`);               // ['1. Anu', '2. Ravi', '3. Annu']
names.map((name, index) => (index % 2 === 0 ? 'even row' : 'odd row'));   // ['even row', 'odd row', 'even row']
[10, 15, 12].map((n, i, arr) => (i === 0 ? 0 : n - arr[i - 1]));    // [0, 5, -3]   (difference from the previous item)
names.map((name, index, arr) => index === arr.length - 1);         // [false, false, true]   (is it the last item)
```

**Tricky follow-ups**

- **The `parseInt` trap.** `map` passes the index as the second argument, and `parseInt`
  treats its second argument as the number base.

```js
['1', '2', '3'].map(parseInt);            // [1, NaN, NaN]
['1', '2', '3'].map(Number);              // [1, 2, 3]
['1', '2', '3'].map(s => parseInt(s, 10));   // [1, 2, 3]
```

- **Index as a React key.** With `key={index}`, deleting the first row makes React think
  the last row was removed. The text typed into row 1 now appears in what used to be row 2.

```jsx
// Bug: type into the inputs, then delete the first player
{players.map((player, index) => (
  <li key={index}>
    {player.name} <input placeholder="note" />
  </li>
))}

// Fix: a stable id from the data
{players.map(player => (
  <li key={player.id}>
    {player.name} <input placeholder="note" />
  </li>
))}
```

- **When is an index key acceptable?** When the list is static: never reordered, filtered,
  inserted into or deleted from, and the rows hold no state of their own.
- **What if the data has no id?** Create one when the data is loaded or the item is
  created, for example with `crypto.randomUUID()`. Do not generate it during render,
  because a new key on every render remounts every row.
- **`map` vs `forEach`.** `map` returns a new array. If you ignore the result, use
  `forEach` or `for...of`.
- **`map` skips holes.** `new Array(3).map(() => 1)` stays empty. Use
  `Array.from({ length: 3 }, () => 1)`.

---

Next: [React hooks, state and performance](02-react-hooks-state-performance.md)
