# More JavaScript questions from real interview experiences

Back to the [index](README.md). First JavaScript page: [01-javascript.md](01-javascript.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- Every `js` block runs as it is in the browser console or with `node`. The value after
  `//` is what that line produces.

| # | Question | Repeats |
|---|---|---|
| J9 | `var` vs `let` vs `const`, hoisting and the temporal dead zone | +4 |
| J10 | `==` vs `===` | +1 |
| J11 | Shallow copy vs deep copy, `structuredClone` vs JSON | +3 |
| J12 | Prototypes and prototypal inheritance | +2 |
| J13 | Make one property immutable and keep the rest editable | +1 |
| J14 | `forEach()` vs `filter()` | +1 |
| J15 | Function currying | +1 |
| J16 | Generator functions | +1 |
| J17 | Garbage collection | |
| J18 | Convert a callback-based function into a Promise | |
| J19 | What happens when you `await` a non-Promise value | |
| J20 | ES6 features | |
| J21 | Lexical scoping | |
| J22 | Output-based questions | +3 |
| J23 | Event delegation, and why it is efficient | |
| J24 | Nullish coalescing (`??`) vs logical OR (`\|\|`) | |
| J25 | `WeakMap` and `WeakSet`, with use cases | |
| J26 | Many chat messages arrive at once: update the DOM without blocking the main thread | |
| J27 | Why JavaScript can freeze the UI, how to debug main-thread blocking, and when to use Web Workers | |

---

### [+4] J9. `var` vs `let` vs `const`, hoisting and the temporal dead zone

Asked as: "var vs let vs const, and what is hoisting?", "Does hoisting apply only to
var, or also to let and const?", "What will be the output of `console.log(a); const a =
10;` and why does it throw?", "What is the Temporal Dead Zone?"

**Say this:** "They differ in three ways. Scope: `var` is function-scoped, `let` and
`const` are block-scoped. Reassignment: `const` cannot be reassigned. Hoisting: before the
code runs, JavaScript registers every declaration in its scope. A `var` is hoisted and
set to `undefined`, so reading it early gives `undefined`. `let` and `const` are hoisted
too, but they are not initialised. From the start of the block until the declaration line
they are in the temporal dead zone, and reading them there throws a ReferenceError.
Function declarations are hoisted together with their body."

| | Scope | Reassign | Redeclare | Read before its line |
|---|---|---|---|---|
| `var` | Function | Yes | Yes | `undefined` |
| `let` | Block | Yes | No | ReferenceError (temporal dead zone) |
| `const` | Block | No | No | ReferenceError (temporal dead zone) |
| `function f() {}` | Function | Yes | Yes | Works, body included |

```js
console.log(a);      // undefined   (the declaration was hoisted, the value was not)
var a = 10;
console.log(a);      // 10
```

```js
console.log(a);      // ReferenceError: Cannot access 'a' before initialization
const a = 10;
```

Proof that `let` is hoisted: the inner `x` hides the outer one from the top of the block,
before its own line.

```js
let x = 'outer';
{
  console.log(x);    // ReferenceError: Cannot access 'x' before initialization
  let x = 'inner';
}
```

```js
console.log(add(2, 3));         // 5           (function declaration: fully hoisted)
console.log(typeof multiply);   // undefined   (only the var is hoisted, not the function)
function add(a, b) {
  return a + b;
}
var multiply = (a, b) => a * b;
```

```js
var name = 'global';
function show() {
  console.log(name);   // undefined   (the local var is hoisted and hides the global one)
  var name = 'local';
  console.log(name);   // local
}
show();
```

**Tricky follow-ups**

- **Is `let` hoisted?** Yes. If it were not, the block example above would print `outer`.
- **`typeof` in the dead zone throws too.** `typeof x` is safe for an undeclared name but
  not for a `let` that is declared later in the same block.
- **`const` needs a value at declaration**, and it stops reassignment only. The contents
  of a `const` object or array can still change.
- **`var` in a loop with `setTimeout`** prints the final value every time, because there
  is one shared variable. `let` creates a new one per iteration.
- **A top-level `var` becomes a property of `window`.** `let` and `const` do not.
- **Classes are hoisted like `let`:** using a class before its declaration throws.

---

### [+1] J10. `==` vs `===`

**Say this:** "`===` compares without converting types, so different types are never
equal. `==` converts the operands to a common type first and then compares, which gives
surprising results. Both compare objects by reference. I always use `===`. The one
exception some teams allow is `value == null`, which is true for both `null` and
`undefined`."

```js
1 === '1';             // false
1 == '1';              // true    (the string becomes a number)
0 == false;            // true
'' == 0;               // true
null == undefined;     // true    (a special rule)
null == 0;             // false   (null only loosely equals undefined)
null >= 0;             // true    (comparison operators convert null to 0)
NaN === NaN;           // false
[1] == 1;              // true    ([1] becomes '1', then 1)
[] == false;           // true    ([] becomes '', then 0; false becomes 0)
[] == ![];             // true    (![] is false, then the line above)

const a = { id: 1 };
const b = { id: 1 };
a === b;               // false   (two different objects)
a == b;                // false   (== does not help with objects)

Object.is(NaN, NaN);   // true
Object.is(0, -0);      // false
0 === -0;              // true
```

**Tricky follow-ups**

- **How does `==` convert?** A boolean becomes a number, a string compared with a number
  becomes a number, and an object compared with a primitive is converted to a primitive
  through `valueOf` or `toString`.
- **How do you check for `NaN`?** `Number.isNaN(value)`, or `Object.is(value, NaN)`.
- **Comparing two objects by content** needs a deep-equal function. See
  [polyfills and utilities](../notes/11-polyfills-and-utilities.md).
- **`switch` and `includes`.** `switch` uses `===`. `includes` uses a comparison that
  treats `NaN` as equal to `NaN`.

---

### [+3] J11. Shallow copy vs deep copy, and `structuredClone` vs `JSON.parse(JSON.stringify())`

**Say this:** "A shallow copy creates a new outer object but the nested objects inside
are still shared with the original. A deep copy duplicates every level, so the two are
fully independent. Spread, `Object.assign` and `slice` are shallow. For a deep copy I use
`structuredClone`. The old JSON trick only works for plain JSON data: it turns dates into
strings, drops `undefined` and functions, and fails on circular references."

```js
const original = { name: 'Anu', address: { city: 'Pune' }, tags: ['vip'] };

const shallow = { ...original };              // the same as Object.assign({}, original)
shallow.name = 'Ravi';                        // top level: independent
shallow.address.city = 'Delhi';               // nested: shared with the original
original.name;                                // 'Anu'
original.address.city;                        // 'Delhi'
shallow.address === original.address;         // true

const deep = structuredClone(original);
deep.address.city = 'Goa';
original.address.city;                        // 'Delhi'
deep.address === original.address;            // false
```

```js
const data = { when: new Date(0), nothing: undefined, count: NaN, ids: new Set([1, 2]) };

const viaJson = JSON.parse(JSON.stringify(data));
typeof viaJson.when;             // 'string'   (the Date became text)
'nothing' in viaJson;            // false      (undefined was dropped)
viaJson.count;                   // null       (NaN became null)
viaJson.ids;                     // {}         (the Set lost its contents)

const viaClone = structuredClone(data);
viaClone.when.getTime();         // 0          (still a real Date)
'nothing' in viaClone;           // true
viaClone.count;                  // NaN
viaClone.ids.has(2);             // true

const node = { name: 'a' };
node.self = node;                // a circular reference
structuredClone(node).self.name; // 'a'
JSON.stringify(node);            // TypeError: Converting circular structure to JSON
```

| Method | Depth | Handles | Fails on |
|---|---|---|---|
| `{ ...obj }`, `Object.assign`, `[...arr]`, `slice()` | Shallow | Everything at the top level | Nested objects stay shared |
| `structuredClone(obj)` | Deep | Dates, Maps, Sets, typed arrays, circular references | Functions and DOM nodes throw. Class instances become plain objects. |
| `JSON.parse(JSON.stringify(obj))` | Deep | Plain JSON data | Dates, `undefined`, `NaN`, Map, Set, functions, circular references |

**Tricky follow-ups**

- **Which one do React state updates need?** A shallow copy of each level you change:
  `{ ...user, address: { ...user.address, city: 'Goa' } }`. Unchanged branches keep their
  reference, which is what lets React skip re-rendering them.
- **`structuredClone` with a function** throws a `DataCloneError`.
- **Write a deep clone yourself.** Recurse through objects and arrays, copy primitives,
  and keep a `WeakMap` of visited objects to handle circular references.
- **Is a deep copy always better?** No. It is slower and uses more memory. Copy only what
  you are going to change.

---

### [+2] J12. What is a prototype? Demonstrate prototypal inheritance

Asked as: "What is Prototypal Inheritance? Demonstrate with an example", "What is a
Prototype in JavaScript?", "How do prototypes and prototype manipulation work?"

**Say this:** "Every object has a hidden link to another object called its prototype.
When I read a property that the object does not have, JavaScript looks on the prototype,
then on that object's prototype, and so on until it reaches `null`. That is the prototype
chain, and it is how inheritance works in JavaScript: objects inherit directly from other
objects. Methods are stored once on the prototype and shared by every instance. `class`
and `extends` are cleaner syntax over the same mechanism."

```js
const animal = {
  eat() {
    return `${this.name} eats`;
  },
};
const dog = Object.create(animal);          // dog's prototype is animal
dog.name = 'Tommy';

dog.eat();                                  // 'Tommy eats'   (found on the prototype)
Object.hasOwn(dog, 'eat');                  // false          (it is not dog's own property)
Object.getPrototypeOf(dog) === animal;      // true

animal.sleep = () => 'zzz';                 // added to the prototype later
dog.sleep();                                // 'zzz'          (the lookup happens at call time)
```

```js
function Player(name) {
  this.name = name;                                   // own property, one per instance
}
Player.prototype.greet = function () {                // shared by every Player
  return `Hi, ${this.name}`;
};
const anu = new Player('Anu');
anu.greet();                                          // 'Hi, Anu'
Object.getPrototypeOf(anu) === Player.prototype;      // true

class Admin extends Player {                          // the same chain, written as a class
  ban() {
    return `${this.name} banned someone`;
  }
}
const boss = new Admin('Asha');
boss.greet();                                         // 'Hi, Asha'   (Admin.prototype → Player.prototype)
boss.ban();                                           // 'Asha banned someone'
Object.getPrototypeOf(Admin.prototype) === Player.prototype;   // true
boss instanceof Player;                               // true
typeof Admin;                                         // 'function'
```

**Tricky follow-ups**

- **`prototype` vs `__proto__`.** `prototype` is a property of constructor functions. It
  becomes the prototype of objects created with `new`. `__proto__` is the old name for an
  object's own link, now read with `Object.getPrototypeOf`.
- **Where does the chain end?** At `Object.prototype`, whose prototype is `null`.
- **Shadowing.** Setting `dog.eat = ...` creates an own property that hides the
  prototype's method. It does not change the prototype.
- **Prototype manipulation.** `Object.setPrototypeOf` changes the link at runtime, and
  adding to `Array.prototype` is how polyfills work. Changing built-in prototypes in
  application code is risky, because every array in the program is affected.
- **What does `new` do?** Creates an object, links it to `Constructor.prototype`, runs
  the constructor with `this` set to it, and returns it.
- **`Object.create(null)`** makes an object with no prototype at all, useful as a pure
  dictionary.

---

### [+1] J13. How do you make one property immutable while keeping the others editable?

**Say this:** "`Object.freeze` locks the whole object, which is too much here. For one
property I use `Object.defineProperty` and set `writable: false`, and `configurable:
false` so it cannot be deleted or redefined. Writes to that property are ignored, or
throw in strict mode, and the other properties stay editable. A getter without a setter
does the same job."

```js
const user = { id: 1, name: 'Anu' };

Object.defineProperty(user, 'id', { writable: false, configurable: false });

user.id = 99;                  // ignored here. In strict mode this throws a TypeError.
user.name = 'Ravi';            // still editable
user.id;                       // 1
user.name;                     // 'Ravi'
delete user.id;                // false
Object.getOwnPropertyDescriptor(user, 'id');   // { value: 1, writable: false, enumerable: true, configurable: false }

const account = {
  get id() {                   // a getter with no setter is also read-only
    return 7;
  },
  balance: 100,
};
account.id = 8;
account.id;                    // 7
account.balance = 50;
account.balance;               // 50
```

| Method | Add properties | Change values | Delete properties |
|---|---|---|---|
| `Object.preventExtensions(obj)` | No | Yes | Yes |
| `Object.seal(obj)` | No | Yes | No |
| `Object.freeze(obj)` | No | No | No |
| `defineProperty(..., { writable: false })` | Yes | Not that one property | Depends on `configurable` |

**Tricky follow-ups**

- **Silent failure.** Outside strict mode the write is ignored without an error. Modules
  and classes are always strict, so there it throws.
- **The value is an object.** `writable: false` stops you replacing it. Its contents can
  still be changed. The same is true of `Object.freeze`, which is shallow.
- **Other ways.** A private class field (`#id`) with only a getter, a `Proxy` with a
  `set` trap, or `readonly` in TypeScript, which is checked at compile time only.
- **Defaults differ.** A property created with `defineProperty` is non-writable,
  non-enumerable and non-configurable unless you say otherwise.

---

### [+1] J14. `forEach()` vs `filter()`: differences, use cases and performance

**Say this:** "`forEach` runs a function for each item and returns `undefined`. It is for
side effects, like logging or updating something outside. `filter` runs a test for each
item and returns a new array with the items that passed, leaving the original unchanged,
so it can be chained. Both visit every element once, so both are O(n). `filter`
additionally allocates the result array. The real mistakes are using `filter` only for a
side effect, or using `forEach` with `push` to do what `filter` does."

| | `forEach` | `filter` |
|---|---|---|
| Purpose | Do something with each item | Select some items |
| Returns | `undefined` | A new array |
| Can be chained | No | Yes |
| Changes the original | Only if your callback does | No |
| Stop early | No | No |

```js
const nums = [1, 2, 3, 4];

const doubled = [];
nums.forEach(n => doubled.push(n * 2));     // used for its side effect
doubled;                                    // [2, 4, 6, 8]
nums.forEach(n => n * 2);                   // undefined   (the return values are thrown away)

nums.filter(n => n % 2 === 0);              // [2, 4]
nums.filter(n => n > 10);                   // []          (always an array, never undefined)
nums;                                       // [1, 2, 3, 4]

[0, 1, '', 'a', null, undefined, NaN].filter(Boolean);   // [1, 'a']   (removes falsy values)
```

**Tricky follow-ups**

- **Can you break out of either?** No. Use `for...of` with `break`, or `some`, `every`
  or `find`, which stop at the first answer.
- **`forEach` with `async` callbacks does not wait.** Use `for...of` with `await`, or
  `Promise.all` with `map`.
- **`filter` copies references, not objects.** The objects in the result are the same
  ones as in the original array.
- **Chaining cost.** `filter().map()` loops twice and creates an intermediate array. For
  very large arrays in hot code, one `reduce` or a `for` loop does it in one pass. For
  normal sizes, readability matters more.
- **`filter` vs `find`.** `find` returns the first match and stops. `filter` returns all
  matches.

---

### [+1] J15. What is function currying, and where is it useful?

**Say this:** "Currying turns a function that takes several arguments into a chain of
functions that each take one. `add(1, 2, 3)` becomes `add(1)(2)(3)`. Each call returns a
function that remembers the earlier arguments through a closure. It is useful for fixing
some arguments once and reusing the result: a logger with a fixed level, an event handler
factory, a filter with a fixed condition."

```js
const add = a => b => c => a + b + c;
add(1)(2)(3);                               // 6

// A general curry: collect arguments until there are enough, then call the function
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...more) => curried.apply(this, [...args, ...more]);
  };
}
const volume = curry((length, width, height) => length * width * height);
volume(2)(3)(4);                            // 24
volume(2, 3)(4);                            // 24
volume(2)(3, 4);                            // 24

// Real uses: configure once, reuse many times
const log = level => message => `[${level}] ${message}`;
const logError = log('ERROR');
logError('Payment failed');                 // '[ERROR] Payment failed'

const hasRole = role => user => user.roles.includes(role);
const users = [{ name: 'Asha', roles: ['admin'] }, { name: 'Vikram', roles: [] }];
users.filter(hasRole('admin')).map(user => user.name);   // ['Asha']

// Interview favourite: keep adding until called with no argument
const sum = a => b => (b === undefined ? a : sum(a + b));
sum(1)(2)(3)();                             // 6
```

**Tricky follow-ups**

- **Currying vs partial application.** Currying always produces one-argument functions.
  Partial application fixes some arguments and returns a function for the rest, for
  example `fn.bind(null, 1)`.
- **`fn.length`** counts declared parameters, but not rest parameters or ones with
  default values, so the general `curry` cannot handle those.
- **In React.** `onChange={handleChange('email')}` is currying. It creates a new function
  on every render, which matters only if the child is memoised.
- **Where else?** Redux middleware has the shape `store => next => action`.

---

### [+1] J16. What are generator functions, and how do they work?

**Say this:** "A generator is a function that can pause and resume. It is written with
`function*`, and calling it does not run the body. It returns an iterator. Each call to
`next()` runs the code up to the next `yield`, hands that value out, and pauses there,
keeping its local variables. Because values are produced only when asked for, generators
are good for lazy or infinite sequences and for making an object iterable. `async` and
`await` were originally built on the same idea."

```js
function* idGenerator() {
  let id = 1;
  while (true) yield id++;          // pauses here until next() is called again
}
const ids = idGenerator();          // nothing has run yet
ids.next();                         // { value: 1, done: false }
ids.next().value;                   // 2

function* range(start, end) {
  for (let i = start; i < end; i++) yield i;
}
[...range(1, 4)];                   // [1, 2, 3]   (generators work with spread and for...of)

function* take(count, iterable) {
  let taken = 0;
  for (const item of iterable) {
    if (taken++ >= count) return;
    yield item;
  }
}
[...take(3, idGenerator())];        // [1, 2, 3]   (three items from an infinite sequence)

function* conversation() {
  const answer = yield 'What is your name?';   // next(value) sends a value back in
  return `Hello, ${answer}`;
}
const chat = conversation();
chat.next();                        // { value: 'What is your name?', done: false }
chat.next('Anu');                   // { value: 'Hello, Anu', done: true }
```

An async generator is a natural fit for paging through an API:

```js
async function* fetchPages(lastPage) {
  for (let page = 1; page <= lastPage; page++) {
    await new Promise(resolve => setTimeout(resolve, 10));   // stands in for a request
    yield `page ${page}`;
  }
}
(async () => {
  for await (const page of fetchPages(3)) console.log(page);
})();
// page 1, page 2, page 3
```

**Tricky follow-ups**

- **Generator vs normal function.** A normal function runs to completion and returns
  once. A generator can produce many values over time and keeps its state between them.
- **The `return` value is not part of iteration.** `for...of` and spread stop at
  `done: true` and ignore the returned value.
- **A generator object runs once.** To iterate again, call the generator function again.
- **`yield*`** delegates to another generator or iterable.
- **Arrow functions cannot be generators.**
- **Where are they used in practice?** Custom iterables with `[Symbol.iterator]`, lazy
  processing of large data, and libraries such as redux-saga.

---

### J17. What is the purpose of garbage collection in JavaScript?

**Say this:** "Garbage collection frees memory automatically, so I do not allocate and
release it by hand. The engine starts from the roots, which are global variables, the
call stack and active closures, and marks every object it can reach. Anything it cannot
reach is removed. A memory leak in JavaScript therefore means an object is still
reachable by accident, for example through a timer, an event listener, a cache that only
grows, or a closure."

```js
const cache = new Map();           // strong references: an entry lives until you delete it
const weakCache = new WeakMap();   // weak keys: an entry can be collected with its key

let user = { id: 1 };
cache.set(user, 'profile data');
weakCache.set(user, 'profile data');

user = null;                       // we dropped our own reference
cache.size;                        // 1   (the Map still reaches the object, so it cannot be collected)
// The WeakMap entry can be collected. It has no size and cannot be listed, for that reason.
```

Common leaks in frontend code:

| Leak | Why the object stays reachable | Fix |
|---|---|---|
| `setInterval` never cleared | The timer keeps its callback and everything it closes over | `clearInterval` in cleanup |
| Event listener on `window` or `document` | The listener keeps the component's data alive | Remove it in cleanup |
| Growing cache or array | Entries are added and never removed | A size limit, or `WeakMap` |
| Detached DOM nodes | A variable still points at a removed element | Drop the reference |
| Unfinished subscriptions | The source keeps calling into the old component | Unsubscribe in cleanup |

**Tricky follow-ups**

- **Can you force garbage collection?** No. You can only make objects unreachable.
- **Do circular references leak?** No. Modern engines use reachability (mark and sweep),
  not reference counting, so two objects that only point at each other are collected.
- **How do you find a leak?** In DevTools Memory, take a heap snapshot, repeat the action
  several times, take another, and compare what grew. Look for detached DOM nodes.
- **Why does GC matter for performance?** Collection pauses the program briefly. Creating
  huge numbers of short-lived objects in a hot loop causes more pauses.
- **`WeakMap` keys must be objects**, and a `WeakMap` cannot be iterated.

A React example of this is [R33](08-react-more.md).

---

### J18. How would you convert a callback-based function into a Promise?

**Say this:** "I wrap it in `new Promise`. Inside, I call the original function and pass
it a callback that calls `reject` if there is an error and `resolve` with the result
otherwise. For functions that follow the Node convention, where the callback is the last
argument and receives `(error, result)`, I can write one generic `promisify` helper. Node
ships one as `util.promisify`."

```js
// An old-style API: callback(error, result)
function readConfig(name, callback) {
  setTimeout(() => {
    if (name === 'missing') callback(new Error('Config not found'));
    else callback(null, { name, theme: 'dark' });
  }, 10);
}

// 1. Wrap one function by hand
function readConfigAsync(name) {
  return new Promise((resolve, reject) => {
    readConfig(name, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

// 2. A generic helper for any function with an (error, result) callback as its last argument
function promisify(fn) {
  return function (...args) {
    return new Promise((resolve, reject) => {
      fn.call(this, ...args, (error, result) => (error ? reject(error) : resolve(result)));
    });
  };
}
const readConfigPromise = promisify(readConfig);

readConfigAsync('app').then(config => console.log(config.theme));               // dark
readConfigPromise('missing').catch(error => console.log(error.message));        // Config not found

// 3. The most common one: setTimeout as a promise
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
sleep(30).then(() => console.log('30ms later'));                                // 30ms later
```

**Tricky follow-ups**

- **The callback fires more than once.** A promise settles only once, so later calls are
  ignored. For repeated events use an event listener or an async iterator instead.
- **Callbacks without an error argument**, such as `setTimeout` or `navigator.geolocation`
  with separate success and error callbacks, need their own wrapper.
- **Why `fn.call(this, ...)`?** So a method that uses `this` still works after wrapping.
- **The function throws synchronously.** The promise executor catches it and rejects.
- **Going the other way** (promise to callback): `promise.then(value => cb(null, value),
  cb)`.

---

### J19. What happens when you `await` a non-Promise value?

**Say this:** "`await` wraps the value with `Promise.resolve`, so a plain value comes
straight back. But it still pauses the function: the rest of the function runs later as a
microtask, after the current synchronous code has finished. If the value is a 'thenable',
meaning any object with a `then` method, `await` calls that method and waits for it."

```js
async function demo() {
  const plain = await 42;                                  // same as await Promise.resolve(42)
  const thenable = await { then(resolve) { resolve('from then()'); } };   // any object with then() is awaited
  return [plain, thenable];
}
demo().then(result => console.log(result));   // [42, 'from then()']
console.log('this runs first');               // await always gives up control, even for a plain value
```

```js
const wait = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));

(async () => {
  const notWaited = await [wait(10, 'a'), wait(10, 'b')];     // an array is not a promise
  console.log(notWaited[0] instanceof Promise);               // true   (the promises inside are still pending)
  console.log(await Promise.all([wait(10, 'a'), wait(10, 'b')]));   // ['a', 'b']
})();
```

**Tricky follow-ups**

- **Is `await 5` useless?** It changes timing. Code after it runs after the current
  synchronous code, which matters in output-order questions.
- **`await` on an array of promises** does not wait for them. Use `Promise.all`.
- **`await` on a function call you forgot to make async** just gives back its return
  value. No error is raised, which hides bugs.
- **`await` outside an async function** is a syntax error, except at the top level of a
  module.
- **`await null` or `await undefined`** resolve to `null` or `undefined`, after one
  microtask tick.

---

### J20. What are the ES6 features? Explain with examples

**Say this:** "ES6, also called ES2015, was the biggest update to the language. The ones
I use every day are `let` and `const`, arrow functions, template literals, destructuring,
default parameters, rest and spread, classes, modules with `import` and `export`,
promises, and `Map` and `Set`."

| Feature | Example | Replaces |
|---|---|---|
| `let`, `const` | `const max = 10` | `var` |
| Arrow functions | `n => n * 2` | `function (n) { return n * 2; }` |
| Template literals | `` `Hi ${name}` `` | `'Hi ' + name` |
| Destructuring | `const { id, name } = user` | `var id = user.id` |
| Default parameters | `function f(page = 1) {}` | `page = page \|\| 1` |
| Rest and spread | `(...args)`, `[...a, ...b]` | `arguments`, `concat` |
| Classes | `class A extends B {}` | Constructor functions |
| Modules | `import x from './x.js'` | Script tags and globals |
| Promises | `fetch(url).then(...)` | Nested callbacks |
| `Map`, `Set` | `new Set([1, 1, 2])` | Objects used as dictionaries |
| `for...of` | `for (const item of list)` | Index loops |
| Shorthand and computed keys | `{ name, [key]: 1 }` | `{ name: name }` |
| Generators, symbols | `function*`, `Symbol()` | Nothing comparable |

```js
const player = { name: 'Anu', chips: 500, tags: ['vip', 'new'] };

const { name, chips = 0, ...rest } = player;                              // destructuring, default, rest
const describe = (label = 'Player') => `${label}: ${name} (${chips})`;    // arrow, default parameter, template literal
describe();                                   // 'Player: Anu (500)'
rest;                                         // { tags: ['vip', 'new'] }

const richer = { ...player, chips: chips + 100 };                         // spread
richer.chips;                                 // 600

const unique = [...new Set([1, 1, 2])];                                   // Set and spread
unique;                                       // [1, 2]

class Table {                                                             // class with a getter
  constructor(id) {
    this.id = id;
  }
  get label() {
    return `Table ${this.id}`;
  }
}
new Table(7).label;                           // 'Table 7'
```

**Tricky follow-ups**

- **What came after ES6?** `async`/`await` (ES2017), object spread (ES2018), optional
  chaining `?.` and nullish coalescing `??` (ES2020). These are often wrongly called ES6.
- **How do old browsers run it?** A transpiler such as Babel rewrites new syntax, and
  polyfills add missing built-ins such as `Promise`.
- **Arrow vs regular function.** No own `this`, no `arguments`, cannot be used with
  `new`.

---

### J21. What is lexical scoping?

**Say this:** "Lexical scoping means a function's scope is decided by where it is written
in the code, not by where it is called from. When a function uses a variable, JavaScript
looks in that function, then in the function that surrounds it in the source code, and so
on outwards. Closures are a direct result: a function carries the scope it was written
in wherever it goes."

```js
const prefix = 'global';

function makeLogger() {
  const prefix = 'inner';
  return () => prefix;              // looks up prefix where this function was written
}

function run(logger) {
  const prefix = 'caller';          // irrelevant: scope does not come from the call site
  return logger();
}

run(makeLogger());                  // 'inner'
```

**Tricky follow-ups**

- **What is not lexical?** `this` in a regular function. It depends on how the function
  is called. In an arrow function `this` is lexical.
- **Scope chain.** The list of scopes searched from the inside out. An inner variable
  with the same name hides the outer one, which is called shadowing.
- **Relation to closures.** Lexical scope is the rule. A closure is a function that keeps
  using that scope after the outer function has returned.

---

### [+3] J22. Output-based questions: predict the output and explain the order

Asked in four of the write-ups. The method for answering aloud:

1. Run all synchronous code top to bottom.
2. Then run every microtask: promise callbacks and code after `await`.
3. Then run timers and events, one at a time, emptying the microtasks after each.
4. For variables, say what is hoisted and whether it is initialised.

**1. The classic, asked word for word in one interview**

```js
console.log('Start');

setTimeout(() => {
  console.log('Timeout');
}, 0);

Promise.resolve().then(() => {
  console.log('Promise');
});

console.log('End');
// Start, End, Promise, Timeout
```

Synchronous lines first, then the promise callback (a microtask), then the timer.

**2. Timers, promises and `await` together**

```js
console.log(1);
setTimeout(() => console.log(2), 0);
Promise.resolve().then(() => {
  console.log(3);
  setTimeout(() => console.log(4), 0);
});
(async () => {
  console.log(5);
  await null;
  console.log(6);
})();
console.log(7);
// 1, 5, 7, 3, 6, 2, 4
```

An async function runs synchronously until its first `await` (5). Microtasks run in the
order they were queued (3, then 6). Timer 2 was scheduled before timer 4.

**3. A promise chain with an error**

```js
Promise.resolve(1)
  .then(value => {
    console.log(value);
    return value + 1;
  })
  .then(value => {
    console.log(value);
    throw new Error('boom');
  })
  .then(value => console.log('skipped', value))
  .catch(error => {
    console.log(error.message);
    return 10;
  })
  .then(value => console.log(value))
  .finally(() => console.log('done'));
// 1, 2, boom, 10, done
```

A thrown error skips every `.then` until the next `.catch`. The value returned by
`.catch` continues down the chain.

**4. Hoisting and scope**

```js
var x = 1;
function test() {
  console.log(x);                    // undefined: the local var x is hoisted and hides the outer one
  var x = 2;
}
test();
console.log(typeof declared, typeof expressed);   // function undefined
function declared() {}
var expressed = function () {};
```

**5. Loops and closures**

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i));   // var 3, three times
for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j));   // let 0, let 1, let 2
```

**6. `this`**

```js
'use strict';
const obj = {
  name: 'obj',
  getName() {
    return this.name;
  },
};
const detached = obj.getName;

console.log(obj.getName());                      // obj
try {
  detached();
} catch (error) {
  console.log(error.name);                       // TypeError: this is undefined in strict mode
}
console.log(detached.call({ name: 'other' }));   // other
```

**7. References and copies**

```js
const a = { n: 1 };
const b = a;              // same object
b.n = 2;
const c = { ...a };       // a new object
c.n = 3;
console.log(a.n, b.n, c.n);   // 2 2 3
```

**8. Type conversion**

```js
console.log(1 + '2' - 1);                    // 11            ('12' - 1)
console.log([] + {});                        // [object Object]
console.log([1, 2, 3] == '1,2,3');           // true
console.log(typeof NaN, NaN === NaN);        // number false
console.log(typeof null, typeof (() => {})); // object function
console.log(0.1 + 0.2 === 0.3);              // false
```

**9. Array traps**

```js
console.log([10, 9, 1].sort());                       // [1, 10, 9]: the default sort compares as text
console.log(['1', '2', '3'].map(parseInt));           // [1, NaN, NaN]: parseInt receives the index as the base
console.log([NaN].includes(NaN), [NaN].indexOf(NaN)); // true -1
const list = [1, 2, 3];
list.length = 0;
console.log(list[0]);                                 // undefined
```

More drills: [output prediction](../drills/output-prediction.md).

---

### J23. How does event delegation work, and why is it efficient?

**Say this:** "Instead of adding a listener to every child element, I add one listener to
a common parent. It works because most events bubble: a click on a button travels up
through its ancestors, so the parent's listener sees it. Inside the handler,
`event.target` is the element that was actually clicked, and I use `closest()` to find
the row or button I care about. It is efficient for three reasons: one listener instead
of hundreds, so less memory and less setup work; elements added later are covered
without any extra code; and there is nothing to clean up when a child is removed."

Save this as an `.html` file and open it in a browser:

```html
<!-- File: delegation.html -->
<ul id="players">
  <li data-id="1">Anu <button data-action="remove">Remove</button></li>
  <li data-id="2">Ravi <button data-action="remove">Remove</button></li>
</ul>
<button id="add">Add player</button>
<p id="log"></p>

<script>
  const list = document.querySelector('#players');
  const log = document.querySelector('#log');
  let nextId = 3;

  // One listener on the parent handles every row, including rows added later
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-action="remove"]');
    if (!button) return;                                // the click was somewhere else in the list
    const row = button.closest('li');
    log.textContent = `Removed player ${row.dataset.id}`;
    row.remove();
  });

  document.querySelector('#add').addEventListener('click', () => {
    const row = document.createElement('li');
    row.dataset.id = String(nextId);
    row.innerHTML = `Player ${nextId} <button data-action="remove">Remove</button>`;
    list.append(row);                                   // no new listener is needed for this row
    nextId += 1;
  });
</script>
```

| | A listener on every child | One delegated listener |
|---|---|---|
| Number of listeners for 1,000 rows | 1,000 | 1 |
| Rows added later | Need their own listener | Covered automatically |
| Rows removed | Listener must be removed, or it may leak | Nothing to clean up |
| Finding what was clicked | The listener already knows | `event.target.closest(selector)` |

**Tricky follow-ups**

- **`event.target` vs `event.currentTarget`.** `target` is the element that was clicked.
  `currentTarget` is the element the listener is attached to, here the list.
- **Why `closest()` and not `event.target.matches()`?** The click may land on something
  inside the button, such as an icon. `closest` walks up from the target to find the
  button.
- **Which events cannot be delegated this way?** Events that do not bubble: `focus`,
  `blur`, `mouseenter`, `mouseleave`. Use `focusin`, `focusout`, `mouseover` and
  `mouseout`, which do bubble, or listen in the capture phase.
- **A child calls `event.stopPropagation()`.** The event never reaches the parent, so the
  delegated handler does not run. This is a common reason "delegation stopped working".
- **Does React use delegation?** Yes. React attaches its listeners once, at the root
  container, and dispatches to your `onClick` handlers itself. That is why adding
  `onClick` to a thousand rows in React does not create a thousand DOM listeners.
- **Any downside?** The handler runs for every click inside the parent and has to filter,
  and it is less obvious from the HTML which elements are interactive.

---

### J24. What is the difference between nullish coalescing (`??`) and logical OR (`||`)?

**Say this:** "Both return the right-hand side as a fallback, but they disagree on when.
`||` falls back for any falsy value: `0`, an empty string, `false`, `NaN`, `null` and
`undefined`. `??` falls back only for `null` and `undefined`. So when `0`, `''` or
`false` are valid values, such as a quantity, an empty name or a switched-off setting,
`||` silently replaces them and `??` keeps them. I use `??` for defaults and `||` only
when I really want every falsy value replaced."

```js
const settings = { volume: 0, nickname: '', darkMode: false, retries: null };

settings.volume || 50;           // 50        (0 is falsy, so the real value is lost)
settings.volume ?? 50;           // 0         (only null and undefined trigger the fallback)
settings.nickname || 'Guest';    // 'Guest'
settings.nickname ?? 'Guest';    // ''
settings.darkMode || true;       // true      (a bug: false can never be chosen)
settings.darkMode ?? true;       // false
settings.retries ?? 3;           // 3
settings.missing ?? 3;           // 3
NaN || 0;                        // 0
NaN ?? 0;                        // NaN       (NaN is not null or undefined)

let count = 0;
count ||= 10;                    // 10        (0 was replaced)
count ??= 20;                    // 10        (kept, because it is not null or undefined)

const user = { profile: null };
user.profile?.name ?? 'Anonymous';   // 'Anonymous'   (optional chaining and ?? work well together)

const greet = (name = 'Guest') => name;
greet(undefined);                // 'Guest'
greet(null);                     // null      (a default parameter applies to undefined only)
```

| | Falls back when the left side is |
|---|---|
| `a \|\| b` | Any falsy value: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN` |
| `a ?? b` | Only `null` or `undefined` |
| Default parameter or destructuring default | Only `undefined` |

**Tricky follow-ups**

- **Mixing them.** `a || b ?? c` is a syntax error. You must add brackets:
  `(a || b) ?? c`.
- **`??=`, `||=` and `&&=`.** They assign only when the left side is nullish, falsy, or
  truthy respectively.
- **When is `||` the right choice?** When an empty string should count as "no value",
  for example `input.trim() || 'Untitled'`.
- **A related React bug.** `{items.length && <List />}` renders `0` on the screen when the
  list is empty, because `&&` returns the falsy left side. Use
  `items.length > 0 && ...`.
- **`null` vs `undefined` from an API.** `??` treats both the same, which is usually what
  you want for display defaults.

---

### J25. Explain `WeakMap` and `WeakSet` with use cases

**Say this:** "A `WeakMap` is a map whose keys must be objects and are held weakly. If
nothing else in the program references a key object, the garbage collector can remove
that entry. A normal `Map` would keep the object alive for ever. A `WeakSet` is the same
idea for a set of objects. Because entries can disappear at any time, neither can be
iterated and neither has a `size`. I use a `WeakMap` to attach extra data to objects I do
not own, such as a cache of results per object or metadata per DOM element, and a
`WeakSet` to remember which objects I have already seen."

```js
// 1. WeakMap: cache a result per object, without keeping the object alive
const cache = new WeakMap();
let calculations = 0;

function totalChips(player) {
  if (cache.has(player)) return cache.get(player);
  calculations++;
  const total = player.stacks.reduce((sum, n) => sum + n, 0);
  cache.set(player, total);
  return total;
}

const anu = { name: 'Anu', stacks: [100, 250] };
totalChips(anu);                 // 350
totalChips(anu);                 // 350
calculations;                    // 1   (the second call came from the cache)

// 2. WeakSet: remember which objects were visited, so a circular reference does not loop for ever
function countObjects(node, seen = new WeakSet()) {
  if (node === null || typeof node !== 'object' || seen.has(node)) return 0;
  seen.add(node);
  return 1 + Object.values(node).reduce((sum, child) => sum + countObjects(child, seen), 0);
}

const first = { name: 'first' };
const second = { name: 'second', friend: first };
first.friend = second;           // the two objects now point at each other
countObjects(first);             // 2

// 3. The limits
cache.size;                      // undefined   (no size and no way to list the entries)
new WeakMap().set('text', 1);    // TypeError: Invalid value used as weak map key
```

| | `Map` / `Set` | `WeakMap` / `WeakSet` |
|---|---|---|
| Keys (or values of a set) | Anything | Objects only |
| Keeps the key alive | Yes, until you delete it | No. The entry goes when the key is unreachable. |
| `size`, iteration, `clear()` | Yes | No |
| Methods | `get`, `set`, `has`, `delete`, and more | `get`, `set`, `has`, `delete` (`add`, `has`, `delete` for a set) |
| Use for | General collections | Data attached to objects that have their own lifetime |

**Real use cases**

- Metadata for DOM elements: when the element is removed from the page, its entry goes
  with it, so there is no leak.
- Memoising a function by its object argument, as above.
- Private data for class instances, which is how it was done before `#private` fields.
- Detecting circular references in a deep clone or deep equal.
- Marking objects as already processed, for example requests that were retried.

**Tricky follow-ups**

- **Why can they not be iterated?** The list of entries would depend on when the garbage
  collector last ran, so the result would be unpredictable.
- **Can you observe an entry being collected?** Not reliably. You cannot force garbage
  collection or know when it happens.
- **Is the value held weakly too?** No. Only the key. The value stays alive as long as
  its key does.
- **Why not use a `Map` and delete entries yourself?** You would have to know exactly
  when each object is no longer needed. Forgetting once is a memory leak.
- **`WeakRef`.** A weak reference to a single object, for advanced caches. Its target can
  vanish at any time, so program logic should not depend on it.

Garbage collection is in J17, and a leak caused by a forgotten listener is in
[R33](08-react-more.md).

---

### J26. Many chat messages arrive at the same time. How do you update the DOM efficiently without blocking the main thread?

Asked as a scenario: "You're building a real-time chat application where multiple
messages arrive simultaneously. How would you ensure the DOM updates efficiently without
blocking the main thread?"

**Say this:** "The mistake is to touch the DOM once per message. Each insertion can cause
a layout, and a burst of hundreds freezes the page. I do three things. Batch: incoming
messages go into an array, and I flush that array once per animation frame, building the
rows in a `DocumentFragment` and inserting them in one operation. Keep the DOM small: cap
the number of rows, or virtualise, so the page does not hold thousands of nodes. Keep
heavy work off the main thread: parsing or formatting large payloads goes to a Web
Worker. I also read layout once before writing, not in between, to avoid forcing extra
layouts."

Save this as an `.html` file and open it in a browser:

```html
<!-- File: chat-batching.html -->
<button id="burst">Receive 500 messages at once</button>
<p id="stats"></p>
<ul id="messages" style="height: 200px; overflow-y: auto"></ul>

<script>
  const list = document.querySelector('#messages');
  const stats = document.querySelector('#stats');
  const MAX_ROWS = 300;              // cap the DOM: the oldest rows are removed
  let pending = [];                  // messages that have arrived but are not on screen yet
  let frameRequested = false;
  let received = 0;
  let domUpdates = 0;

  // Called for every incoming message, for example from socket.onmessage
  function onMessage(message) {
    received += 1;
    pending.push(message);                              // cheap: no DOM work here
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(flush);                     // at most one DOM update per frame
    }
  }

  function flush() {
    frameRequested = false;
    const batch = pending;
    pending = [];

    // Read layout once, before any writes
    const wasAtBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 20;

    const fragment = document.createDocumentFragment(); // built off-screen
    for (const message of batch) {
      const row = document.createElement('li');
      row.textContent = `${message.author}: ${message.text}`;   // textContent, never innerHTML, for user text
      fragment.append(row);
    }
    list.append(fragment);                              // one insertion for the whole batch
    while (list.children.length > MAX_ROWS) list.firstElementChild.remove();

    if (wasAtBottom) list.scrollTop = list.scrollHeight;        // follow new messages only if the user was at the bottom
    domUpdates += 1;
    stats.textContent = `${received} messages received, ${domUpdates} DOM updates, ${list.children.length} rows in the DOM`;
  }

  document.querySelector('#burst').addEventListener('click', () => {
    for (let i = 1; i <= 500; i++) onMessage({ author: `user${i % 7}`, text: `message ${i}` });
  });
</script>
```

One click shows "500 messages received, 1 DOM updates, 300 rows in the DOM".

| Problem | Technique |
|---|---|
| A DOM write per message | Buffer, and flush once per frame with `requestAnimationFrame` |
| Many separate insertions | Build a `DocumentFragment` and insert it once |
| Thousands of rows | Cap the history or virtualise the list |
| Reading layout between writes forces extra layouts | Read first (`scrollHeight`), then write |
| Parsing or formatting blocks the thread | Web Worker, or split the work into chunks and yield |
| Off-screen rows still cost rendering | `content-visibility: auto` |
| The view jumps while the user reads old messages | Auto-scroll only when the user is already at the bottom |

**Tricky follow-ups**

- **Why `requestAnimationFrame` and not `setTimeout`?** It runs just before the browser
  paints, so there is exactly one update per frame, and it pauses in a background tab.
- **How is this done in React?** The same idea: collect messages in a ref and call
  `setState` once per frame or on a short timer, memoise the message component, use
  stable ids as keys, and virtualise the list. React already batches several `setState`
  calls made in the same tick.
- **Messages arrive out of order or twice.** Give every message an id and a sequence
  number. Ignore duplicates and insert by sequence.
- **What counts as "blocking"?** Any task longer than about 50ms delays input. Check the
  Performance panel for long tasks while a burst arrives.
- **User text and `innerHTML`.** Inserting user text as HTML is an XSS hole. Use
  `textContent`.

Related: streaming tokens in [R35](08-react-more.md), and a real-time dashboard in
[system design D3](system-design/02-design-problems.md).

---

### J27. Why can JavaScript freeze the browser UI? How do you debug main-thread blocking, and when should you use Web Workers?

Asked as: "Why can JavaScript execution freeze the browser UI?", "API responses arrive
quickly, but the UI freezes during data processing. How would you debug main-thread
blocking?", "When should you use Web Workers in frontend applications?"

**Say this:** "The browser has one main thread, and it does three jobs on it: runs my
JavaScript, calculates layout and paints, and handles user input. They take turns. While
a piece of JavaScript is running, nothing else can happen: no click is handled and no
frame is drawn. So if processing a response takes two seconds, the page is frozen for two
seconds, however fast the network was. To debug it I record the action in the Performance
panel, look for long tasks, which are anything over 50 milliseconds, and read the flame
chart to see which function used the time. Then I fix it in this order: do less work, do
it in small pieces and yield in between, or move it to a Web Worker. A worker runs on
another thread, so it suits heavy calculation that does not need the DOM: parsing and
transforming large data, sorting or searching a big list, image processing."

Save this as an `.html` file and open it in a browser. The counter shows whether the page
is alive:

```html
<!-- File: web-worker.html -->
<button id="main">Sum on the main thread</button>
<button id="worker">Sum in a Web Worker</button>
<p>Counter (it stops while the page is frozen): <span id="ticks">0</span></p>
<p id="result"></p>

<script>
  const LIMIT = 2_000_000_000;
  const result = document.querySelector('#result');

  // Updates ten times a second, so a freeze is easy to see
  let ticks = 0;
  setInterval(() => {
    document.querySelector('#ticks').textContent = String(++ticks);
  }, 100);

  function slowSum(limit) {
    let total = 0;
    for (let i = 0; i < limit; i++) total += i % 7;
    return total;
  }

  document.querySelector('#main').addEventListener('click', () => {
    const started = performance.now();
    const total = slowSum(LIMIT);                       // nothing else can run until this returns
    result.textContent = `Main thread: ${total} in ${Math.round(performance.now() - started)}ms. The counter stopped.`;
  });

  // The worker's code. Normally it lives in its own file, for example sum.worker.js.
  const workerSource = `
    ${slowSum.toString()}
    self.onmessage = event => self.postMessage(slowSum(event.data));
  `;
  const workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));

  document.querySelector('#worker').addEventListener('click', () => {
    const started = performance.now();
    const worker = new Worker(workerUrl);
    worker.onmessage = event => {
      result.textContent = `Worker: ${event.data} in ${Math.round(performance.now() - started)}ms. The counter kept running.`;
      worker.terminate();                               // free the thread when the job is done
    };
    worker.onerror = () => {
      result.textContent = 'The worker failed.';
    };
    worker.postMessage(LIMIT);                          // data is copied to the worker, not shared
    result.textContent = 'Working in the background…';
  });
</script>
```

**How to debug main-thread blocking**

1. Open DevTools, Performance panel. Turn on CPU throttling (4x) so it behaves like a
   phone.
2. Record, do the action that freezes, stop.
3. Look at the Main track. Long tasks have a red corner. Anything over 50ms delays input.
4. Click the long task and open "Bottom-up": it lists the functions by time spent.
5. Decide which kind it is: your own calculation, `JSON.parse` of a huge response,
   rendering too many elements, or layout being recalculated in a loop.
6. Fix the biggest one, record again, and compare.

| The work is | Fix |
|---|---|
| More than the user needs | Do less: paginate, filter on the server, use a better algorithm |
| Needed, but not all at once | Split it into chunks and yield between them (see [W6](09-web-apis-and-production.md)) |
| Needed, heavy, and does not touch the DOM | A Web Worker |
| Rendering thousands of elements | Virtualise (see [R11](02-react-hooks-state-performance.md)) |
| Not urgent | Run it later: after the first paint, or when the browser is idle |

| Use a Web Worker for | Do not use one for |
|---|---|
| Parsing, transforming or validating large data | Waiting for a network response. That is already non-blocking. |
| Sorting, filtering or searching 100,000 rows | Anything that must read or change the DOM |
| Image, audio or video processing | Small tasks: starting a worker and copying data has a cost |
| Encryption, hashing, compression | Sharing live state. A worker gets copies, through messages. |
| Syntax highlighting, spell checking, search indexes | |

**Tricky follow-ups**

- **Does `async`/`await` stop the freeze?** No. `await` only frees the thread while
  waiting. The calculation between two `await`s still blocks.
- **The API was fast, so why is it slow?** Look at what happens after the response
  arrives: parsing, mapping and sorting a large payload, then rendering it.
- **How does a worker talk to the page?** With `postMessage` in both directions. The data
  is copied. Large binary data can be transferred instead of copied, by passing it as a
  transferable `ArrayBuffer`.
- **What can a worker not do?** Use `document`, `window` or React state. It posts a
  result, and the page calls `setState`.
- **In a bundler.** `new Worker(new URL('./sum.worker.ts', import.meta.url), { type:
  'module' })`. A library such as Comlink makes the worker look like an async function.
- **Web Worker vs service worker.** A Web Worker does calculations for one page. A
  service worker is a network proxy shared by all pages of the site.
- **How do you yield without a worker?** `await new Promise(resolve =>
  setTimeout(resolve))` between chunks, or `scheduler.yield()` where it is supported.
- **Which metric shows this to real users?** INP, Interaction to Next Paint.

Related: the event loop in [J2](01-javascript.md), batching DOM updates in J26, and
1 lakh records in [W6](09-web-apis-and-production.md).

---

Next: [HTML, CSS and accessibility](07-html-css-accessibility.md)
