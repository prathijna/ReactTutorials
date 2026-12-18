# More JavaScript questions from real interview experiences

Back to the [index](README.md). First JavaScript page: [01-javascript.md](01-javascript.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- Every `js` block runs as it is in the browser console or with `node`. The value after
  `//` is what that line produces.

| # | Question | Repeats |
|---|---|---|
| J9 | `var` vs `let` vs `const`, hoisting and the temporal dead zone | +3 |
| J10 | `==` vs `===` | |
| J11 | Shallow copy vs deep copy, `structuredClone` vs JSON | +2 |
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

---

### [+3] J9. `var` vs `let` vs `const`, hoisting and the temporal dead zone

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

### J10. `==` vs `===`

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

### [+2] J11. Shallow copy vs deep copy, and `structuredClone` vs `JSON.parse(JSON.stringify())`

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

Next: [HTML, CSS and accessibility](07-html-css-accessibility.md)
