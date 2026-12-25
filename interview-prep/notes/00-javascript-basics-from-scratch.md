# 00 — JavaScript basics from scratch (detailed)

This is the slow, beginner-friendly version of the language basics. Pages 03 to 12 cover
the same topics in a denser, interview-speed form. Read this page first if anything there
feels too fast.

Every code block is self-contained: paste it into the browser console, or save it in a
`.js` file and run it with `node`. The value after `//` is what that line produces.

## Contents

1. [Variables](#1-variables)
2. [Data types](#2-data-types)
3. [Value vs reference](#3-value-vs-reference)
4. [Type conversion and equality](#4-type-conversion-and-equality)
5. [Operators](#5-operators)
6. [Conditions and loops](#6-conditions-and-loops)
7. [Functions](#7-functions)
8. [Scope and hoisting](#8-scope-and-hoisting)
9. [Closures](#9-closures)
10. [The this keyword](#10-the-this-keyword)
11. [Objects](#11-objects)
12. [Destructuring, spread and rest](#12-destructuring-spread-and-rest)
13. [Arrays: every method](#13-arrays-every-method)
14. [Map and Set](#14-map-and-set)
15. [Prototypes and classes](#15-prototypes-and-classes)
16. [Asynchronous JavaScript](#16-asynchronous-javascript)
17. [Error handling](#17-error-handling)
18. [Modules](#18-modules)
19. [DOM and events](#19-dom-and-events)
20. [Interview checks](#20-interview-checks)

## 1. Variables

A variable is a named box that holds a value. JavaScript has three keywords to create one.

```js
let age = 25;          // can be changed later
age = 26;
const name = 'Asha';   // cannot be reassigned
var city = 'Pune';     // old style, avoid in new code
```

| | Scope | Can reassign | Can redeclare | Used before its line |
|---|---|---|---|---|
| `var` | Whole function | Yes | Yes | `undefined` |
| `let` | Block `{ }` | Yes | No | ReferenceError |
| `const` | Block `{ }` | No | No | ReferenceError |

### Block scope vs function scope

```js
if (true) {
  var a = 1;   // function-scoped: leaks out of the block
  let b = 2;   // block-scoped: stays inside { }
}
console.log(a);   // 1
console.log(b);   // ReferenceError: b is not defined
```

### `const` stops reassignment, not changes inside an object

```js
const user = { name: 'Asha' };
user.name = 'Ravi';       // allowed: changing what is inside the object
user.age = 30;            // allowed: adding a property
user;                     // { name: 'Ravi', age: 30 }
user = { name: 'New' };   // TypeError: Assignment to constant variable.
```

`const` means the variable always points to the same thing. It does not make that thing
read-only.

**Rule of thumb:** use `const` by default, `let` only when you need to reassign, and
never `var`.

## 2. Data types

There are seven primitive types. Everything else is an object.

| Type | Example | Notes |
|---|---|---|
| `string` | `'hello'`, `"hi"`, `` `hi` `` | Text |
| `number` | `42`, `3.14`, `NaN`, `Infinity` | One type for integers and decimals |
| `boolean` | `true`, `false` | |
| `undefined` | `undefined` | "No value has been assigned" |
| `null` | `null` | "Empty on purpose" |
| `bigint` | `10n` | Very large integers |
| `symbol` | `Symbol('id')` | Unique identifiers |
| object | `{}`, `[]`, `function () {}`, `new Date()` | Collections and anything complex |

### `typeof`

```js
typeof 'hello';          // 'string'
typeof 42;               // 'number'
typeof 3.14;             // 'number'
typeof true;             // 'boolean'
typeof undefined;        // 'undefined'
typeof null;             // 'object'    (a famous old bug: null is a primitive)
typeof 10n;              // 'bigint'
typeof Symbol('id');     // 'symbol'
typeof {};               // 'object'
typeof [];               // 'object'    (use Array.isArray to detect arrays)
typeof function () {};   // 'function'
```

### `undefined` vs `null`

```js
let notAssigned;
notAssigned;                 // undefined  (declared, no value yet)
const obj = {};
obj.missing;                 // undefined  (property does not exist)
function nothing() {}
nothing();                   // undefined  (function returned nothing)
const selectedUser = null;   // you set this yourself to mean "no user"
```

JavaScript gives you `undefined`. You choose to write `null`.

### Numbers

```js
0.1 + 0.2;                // 0.30000000000000004  (decimals are stored in binary)
0.1 + 0.2 === 0.3;        // false
(0.1 + 0.2).toFixed(2);   // '0.30'   (toFixed returns a string)
10 / 3;                   // 3.3333333333333335
10 % 3;                   // 1        (remainder)
2 ** 3;                   // 8        (power)
1 / 0;                    // Infinity
Number('42');             // 42
Number('42px');           // NaN      (not a valid number)
Number('');               // 0
parseInt('42px', 10);     // 42       (reads digits until it hits a non-digit)
parseFloat('3.14abc');    // 3.14
typeof NaN;               // 'number'
NaN === NaN;              // false    (NaN is not equal to anything, even itself)
Number.isNaN(NaN);        // true     (the correct way to check)
Number.isInteger(5);      // true
Math.round(2.5);          // 3
Math.floor(2.9);          // 2
Math.ceil(2.1);           // 3
Math.trunc(-2.9);         // -2
Math.max(1, 5, 3);        // 5
Math.min(1, 5, 3);        // 1
Math.abs(-7);             // 7
```

### Strings

Strings are immutable: every method returns a new string and leaves the original alone.

```js
const s = 'Hello World';
s.length;                         // 11
s[0];                             // 'H'
s.at(-1);                         // 'd'
s.toUpperCase();                  // 'HELLO WORLD'
s.toLowerCase();                  // 'hello world'
s.includes('World');              // true
s.startsWith('Hello');            // true
s.endsWith('World');              // true
s.indexOf('o');                   // 4
s.slice(0, 5);                    // 'Hello'
s.slice(-5);                      // 'World'
s.split(' ');                     // ['Hello', 'World']
s.replace('World', 'JS');         // 'Hello JS'
'a-b-c'.replaceAll('-', '+');     // 'a+b+c'
'  hi  '.trim();                  // 'hi'
'ab'.repeat(3);                   // 'ababab'
'5'.padStart(3, '0');             // '005'
s.split('').reverse().join('');   // 'dlroW olleH'
`Length is ${s.length}`;          // 'Length is 11'   (template literal)
s;                                // 'Hello World'    (unchanged)
```

## 3. Value vs reference

- **Primitives** are copied and compared by their actual value.
- **Objects** (including arrays and functions) are copied and compared by reference. The
  variable holds a pointer to the object in memory, not the object itself.

```js
let a = 10;
let b = a;        // b gets its own copy of the value
b = 20;
a;                // 10

const p1 = { name: 'Asha' };
const p2 = p1;    // p2 gets a copy of the reference: both point to one object
p2.name = 'Ravi';
p1.name;          // 'Ravi'
p1 === p2;        // true   (same object)

const o1 = { x: 1 };
const o2 = { x: 1 };
o1 === o2;        // false  (two different objects that look the same)
```

### Passing to functions

```js
function change(num, obj) {
  num = 99;           // changes only the local copy
  obj.name = 'New';   // changes the caller's object
}
let n = 1;
const person = { name: 'Old' };
change(n, person);
n;             // 1
person.name;   // 'New'
```

### Shallow copy vs deep copy

```js
const original = { name: 'Asha', address: { city: 'Pune' } };

const shallow = { ...original };    // copies the first level only
shallow.name = 'Ravi';
shallow.address.city = 'Delhi';
original.name;                      // 'Asha'
original.address.city;              // 'Delhi'   (the nested object is shared)

const deep = structuredClone(original);   // copies every level
deep.address.city = 'Goa';
original.address.city;              // 'Delhi'
```

To compare two objects by content, you need a deep-equal function. See
[11 — Polyfills and utilities](11-polyfills-and-utilities.md).

## 4. Type conversion and equality

### Truthy and falsy

When JavaScript needs a boolean (in `if`, `&&`, `!`), it converts the value. Only these
eight values are falsy: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`.
Everything else is truthy.

```js
Boolean(0);       // false
Boolean('');      // false
Boolean(null);    // false
Boolean('0');     // true   (a non-empty string)
Boolean([]);      // true   (an empty array is still an object)
Boolean({});      // true
!!'hello';        // true   (!! is a shortcut for Boolean())
```

### Automatic conversion (coercion)

```js
'5' + 1;          // '51'   (+ with a string joins text)
'5' - 1;          // 4      (-, *, / always convert to numbers)
'5' * '2';        // 10
true + 1;         // 2
1 + 2 + '3';      // '33'   (left to right: 3, then '3' + '3')
'1' + 2 + 3;      // '123'
null + 1;         // 1
undefined + 1;    // NaN
'abc' - 1;        // NaN
[] + [];          // ''
```

### Converting on purpose

```js
String(123);        // '123'
(123).toString();   // '123'
Number('12');       // 12
+'12';              // 12
parseInt('12.9');   // 12
Boolean('hi');      // true
```

### `==` vs `===`

- `===` (strict): no conversion. Different types are never equal.
- `==` (loose): converts the types first, then compares.

```js
1 === '1';             // false
1 == '1';              // true
0 == false;            // true
'' == 0;               // true
null == undefined;     // true
null === undefined;    // false
null == 0;             // false
NaN == NaN;            // false
Object.is(NaN, NaN);   // true
```

Always use `===`. The one common exception is `value == null`, which is true for both
`null` and `undefined`.

## 5. Operators

### Arithmetic and assignment

```js
7 % 2;        // 1
let i = 5;
i++;          // 5   (returns the old value, then adds 1)
i;            // 6
++i;          // 7   (adds 1 first, then returns)

let count = 10;
count += 5;   // 15
count -= 3;   // 12
count *= 2;   // 24
count /= 4;   // 6
```

### Logical operators return a value, not always a boolean

- `a && b`: returns `a` if `a` is falsy, otherwise `b`.
- `a || b`: returns `a` if `a` is truthy, otherwise `b`.
- `a ?? b`: returns `b` only when `a` is `null` or `undefined`.

```js
true && 'yes';        // 'yes'
false && 'yes';       // false
0 || 'default';       // 'default'
'hi' || 'default';    // 'hi'
0 ?? 'default';       // 0
null ?? 'default';    // 'default'
!true;                // false

let title = null;
title ??= 'Untitled';   // 'Untitled'   (assign only if null or undefined)
```

Use `??` for defaults when `0` or `''` are valid values.

### Optional chaining and ternary

```js
const user = { profile: { name: 'Asha' } };
user.profile.name;      // 'Asha'
user.address?.city;     // undefined   (stops safely instead of crashing)
user.sayHi?.();         // undefined   (calls the function only if it exists)
user.address.city;      // TypeError: Cannot read properties of undefined (reading 'city')

const age = 20;
const label = age >= 18 ? 'adult' : 'minor';
label;                  // 'adult'
```

## 6. Conditions and loops

### `if` and `switch`

```js
const score = 80;
let grade;
if (score >= 90) {
  grade = 'A';
} else if (score >= 75) {
  grade = 'B';
} else {
  grade = 'C';
}
grade;   // 'B'

const day = 'sat';
let type;
switch (day) {
  case 'sat':
  case 'sun':
    type = 'weekend';
    break;            // without break, execution falls into the next case
  default:
    type = 'weekday';
}
type;    // 'weekend'
```

### Loops

```js
for (let i = 0; i < 3; i++) console.log(i);                  // 0 1 2

let n = 3;
while (n > 0) {
  n--;
}
n;                                                           // 0

let tries = 0;
do {
  tries++;            // runs at least once, then checks the condition
} while (tries < 1);
tries;                                                       // 1

for (const fruit of ['apple', 'mango']) console.log(fruit);  // apple mango
for (const ch of 'hi') console.log(ch);                      // h i
for (const key in { a: 1, b: 2 }) console.log(key);          // a b
```

| Loop | Gives you | Use for |
|---|---|---|
| `for (let i = 0; ...)` | Index | When you need the index or want to skip steps |
| `for...of` | Values | Arrays, strings, Map, Set |
| `for...in` | Keys | Plain objects only, not arrays |
| `while` | | Repeat until a condition becomes false |
| `do...while` | | Same, but the body runs at least once |

### `break` and `continue`

```js
for (let i = 0; i < 5; i++) {
  if (i === 1) continue;   // skip the rest of this round
  if (i === 3) break;      // leave the loop completely
  console.log(i);          // 0 2
}
```

## 7. Functions

A function is a reusable block of code. It takes inputs (parameters) and gives back an
output (`return`).

### Three ways to write one

```js
function add(a, b) {                   // function declaration
  return a + b;
}
const subtract = function (a, b) {     // function expression
  return a - b;
};
const multiply = (a, b) => a * b;      // arrow function: one expression, returned automatically
const square = n => n * n;             // one parameter needs no brackets
const makeUser = name => ({ name });   // returning an object needs ( )

add(2, 3);          // 5
subtract(5, 2);     // 3
multiply(2, 4);     // 8
square(4);          // 16
makeUser('Asha');   // { name: 'Asha' }
```

### Parameters and return values

```js
function greet(name = 'Guest') {    // default parameter
  return `Hello ${name}`;
}
greet();            // 'Hello Guest'
greet('Asha');      // 'Hello Asha'

function sum(...numbers) {          // rest parameter: collects all arguments into an array
  return numbers.reduce((total, n) => total + n, 0);
}
sum(1, 2, 3);       // 6

function add(a, b) {
  return a + b;
}
add(1);             // NaN         (b is undefined)
add(1, 2, 3);       // 3           (extra arguments are ignored)

function noReturn() {}
noReturn();         // undefined   (no return statement)
```

### Functions are values

You can store a function in a variable, pass it to another function, or return it from a
function.

- **Callback**: a function passed into another function to be called later.
- **Higher-order function**: a function that takes or returns a function.

```js
function repeat(times, callback) {
  for (let i = 0; i < times; i++) callback(i);
}
repeat(3, i => console.log(i));   // 0 1 2

function multiplier(factor) {
  return n => n * factor;
}
const double = multiplier(2);
double(5);                        // 10
```

### Regular function vs arrow function

| | Regular function | Arrow function |
|---|---|---|
| Own `this` | Yes, set by how it is called | No, uses `this` from the surrounding code |
| `arguments` object | Yes | No, use `...rest` |
| Can be used with `new` | Yes | No |
| Hoisted | Declarations are | No |
| Best for | Object methods, constructors | Callbacks, short helpers |

### IIFE (immediately invoked function expression)

A function that runs as soon as it is defined. It was used to create a private scope
before `let` and modules existed.

```js
(function () {
  const secret = 'hidden';
})();
typeof secret;   // 'undefined'   (secret does not exist outside)
```

## 8. Scope and hoisting

### Scope

Scope is the area of code where a variable can be used.

- **Global scope**: declared outside everything, visible everywhere.
- **Function scope**: declared inside a function, visible only in that function.
- **Block scope**: `let` and `const` inside `{ }`, visible only in that block.

Inner code can read outer variables. Outer code cannot read inner variables. JavaScript
looks for a variable in the current scope, then the one outside it, and so on up to the
global scope. This is the **scope chain**.

```js
const globalVar = 'global';
function outer() {
  const outerVar = 'outer';
  function inner() {
    const innerVar = 'inner';
    return `${globalVar} ${outerVar} ${innerVar}`;
  }
  return inner();
}
outer();           // 'global outer inner'
typeof outerVar;   // 'undefined'   (not visible outside the function)
```

Scope is decided by where the code is written, not where it is called from. This is
called **lexical scope**.

### Hoisting

Before running your code, JavaScript scans it and registers all declarations. It looks as
if they were moved to the top of their scope.

| Declaration | Hoisted | Value before its line |
|---|---|---|
| `var x = 1` | Yes | `undefined` |
| `let x = 1`, `const x = 1` | Yes | Cannot be used (temporal dead zone) |
| `function f() {}` | Yes, with its body | Works |
| `var f = function () {}`, `var f = () => {}` | Only the variable | `undefined`, so calling it fails |
| `class A {}` | Yes | Cannot be used (temporal dead zone) |

```js
console.log(a);   // undefined   (var is hoisted, its value is not)
var a = 1;
console.log(a);   // 1
```

```js
console.log(b);   // ReferenceError: Cannot access 'b' before initialization
let b = 2;
```

```js
sayHi();          // logs hi   (function declarations are fully hoisted)
function sayHi() {
  console.log('hi');
}
```

```js
sayBye();         // TypeError: sayBye is not a function
var sayBye = function () {
  console.log('bye');
};
```

The **temporal dead zone** is the gap between the start of the block and the line where a
`let` or `const` is declared. Using the variable in that gap throws an error.

## 9. Closures

A closure is a function that remembers the variables from the place where it was
created, even after that outer function has finished running.

```js
function createCounter() {
  let count = 0;             // lives on after createCounter returns
  return function () {
    count++;
    return count;
  };
}
const counterA = createCounter();
counterA();   // 1
counterA();   // 2
const counterB = createCounter();
counterB();   // 1   (each call to createCounter makes a separate count)
```

### Private data

```js
function createAccount(balance) {
  return {
    deposit(amount) {
      balance += amount;
      return balance;
    },
    getBalance() {
      return balance;
    },
  };
}
const account = createAccount(100);
account.deposit(50);     // 150
account.getBalance();    // 150
account.balance;         // undefined   (cannot be reached from outside)
```

### The loop puzzle

A closure keeps a link to the variable, not a snapshot of its value. It reads the
variable only when it runs.

```js
const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}
withVar.map(fn => fn());   // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}
withLet.map(fn => fn());   // [0, 1, 2]
```

- `var`: one shared `i` for the whole loop. The functions run after the loop, when `i`
  is already 3.
- `let`: a new `j` for every iteration, so each function has its own.

The `setTimeout` version asked in interviews is the same thing. `setTimeout` is only a way
to run the functions after the loop has ended.

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));   // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j));   // 0 1 2
```

### Where closures are used

- Counters and private state.
- Event handlers and callbacks that need data from the surrounding function.
- Function factories such as `multiplier(2)`.
- `debounce`, `throttle`, `memoize` and `once` (see
  [07 — Functions](07-functions-and-functional-programming.md)).
- React hooks.

## 10. The this keyword

`this` is decided by how a function is called, not where it is written.

| How the function is called | `this` is |
|---|---|
| `obj.method()` | `obj` (whatever is left of the dot) |
| `fn()` | `undefined` in strict mode, the global object otherwise |
| `new Fn()` | The new object being created |
| `fn.call(x)`, `fn.apply(x)`, `fn.bind(x)()` | `x` |
| Arrow function | `this` of the surrounding code |
| DOM event handler (regular function) | The element the listener is attached to |

Modules and classes are always in strict mode.

```js
const user = {
  name: 'Asha',
  greet() {
    return `Hi, ${this.name}`;
  },
};
user.greet();                 // 'Hi, Asha'

function showThis() {
  'use strict';
  return this;
}
showThis();                   // undefined

function User(name) {
  this.name = name;           // with new, this is the brand-new object
}
new User('Ravi').name;        // 'Ravi'
```

### Losing `this`

```js
const user = {
  name: 'Asha',
  greet() {
    return `Hi, ${this.name}`;
  },
};
const greet = user.greet;              // the function is copied without its object
// greet() no longer has user as this: it throws in strict mode
const bound = user.greet.bind(user);   // fix: bind this permanently
bound();                               // 'Hi, Asha'
```

This happens whenever you pass a method as a callback, for example
`setTimeout(user.greet, 100)` or `button.addEventListener('click', user.greet)`.

### `call`, `apply`, `bind`

```js
function introduce(greeting, punctuation) {
  return `${greeting}, I am ${this.name}${punctuation}`;
}
const asha = { name: 'Asha' };
introduce.call(asha, 'Hi', '!');          // 'Hi, I am Asha!'     arguments one by one
introduce.apply(asha, ['Hello', '.']);    // 'Hello, I am Asha.'  arguments as an array
const introAsha = introduce.bind(asha, 'Hey');   // returns a new function, runs later
introAsha('?');                           // 'Hey, I am Asha?'
```

### Arrow functions and `this`

```js
const team = {
  name: 'Dev',
  members: ['A', 'B'],
  list() {
    return this.members.map(m => `${m} is in ${this.name}`);   // arrow keeps this = team
  },
};
team.list();     // ['A is in Dev', 'B is in Dev']

const obj = {
  regular() {
    return this === obj;
  },
  arrow: () => this === obj,   // arrow takes this from outside the object
};
obj.regular();   // true
obj.arrow();     // false
```

Use regular functions for object methods and arrow functions for callbacks inside them.

## 11. Objects

An object is a collection of key-value pairs (properties).

### Create, read, update, delete

```js
const user = {
  name: 'Asha',
  age: 25,
  'favorite color': 'blue',     // keys with spaces need quotes
  greet() {
    return `Hi, ${this.name}`;
  },
};
user.name;                      // 'Asha'   (dot notation)
user['age'];                    // 25       (bracket notation)
user['favorite color'];         // 'blue'   (brackets are required here)
const key = 'name';
user[key];                      // 'Asha'   (brackets allow a variable as the key)
user.email;                     // undefined
user.email = 'a@x.com';         // add
user.age = 26;                  // update
delete user.age;                // true
'name' in user;                 // true
Object.hasOwn(user, 'age');     // false
user.greet();                   // 'Hi, Asha'
```

### Shorthand and computed keys

```js
const name = 'Asha';
const age = 25;
const field = 'city';
const person = { name, age, [field]: 'Pune' };
person;   // { name: 'Asha', age: 25, city: 'Pune' }
```

### Useful `Object` methods

```js
const car = { brand: 'Tata', year: 2024 };
Object.keys(car);                            // ['brand', 'year']
Object.values(car);                          // ['Tata', 2024]
Object.entries(car);                         // [['brand', 'Tata'], ['year', 2024]]
Object.fromEntries([['a', 1], ['b', 2]]);    // { a: 1, b: 2 }
Object.assign({}, car, { year: 2025 });      // { brand: 'Tata', year: 2025 }

const frozen = Object.freeze({ a: 1 });
frozen.a = 2;                                // ignored (TypeError in strict mode)
frozen.a;                                    // 1
Object.isFrozen(frozen);                     // true
```

### Looping over an object

```js
const car = { brand: 'Tata', year: 2024 };
for (const key in car) console.log(key, car[key]);                         // brand Tata year 2024
for (const [key, value] of Object.entries(car)) console.log(key, value);   // brand Tata year 2024
Object.keys(car).forEach(key => console.log(key));                         // brand year
```

### JSON

JSON is a text format for sending objects over the network.

```js
const json = JSON.stringify({ a: 1, b: [1, 2] });
json;                                        // '{"a":1,"b":[1,2]}'
JSON.parse(json).b;                          // [1, 2]
JSON.stringify({ a: undefined, b() {} });    // '{}'   (undefined and functions are dropped)
```

## 12. Destructuring, spread and rest

### Object destructuring

```js
const user = { name: 'Asha', age: 25, address: { city: 'Pune' } };
const { name, age } = user;               // pull properties into variables
const { name: userName } = user;          // rename
const { country = 'India' } = user;       // default when the property is missing
const { address: { city } } = user;       // nested
const { age: years, ...others } = user;   // rest: everything else
name;       // 'Asha'
userName;   // 'Asha'
country;    // 'India'
city;       // 'Pune'
others;     // { name: 'Asha', address: { city: 'Pune' } }
```

### Array destructuring

```js
const [first, second] = [10, 20, 30];
const [head, ...tail] = [1, 2, 3];
const [, , third] = [1, 2, 3];      // skip items with empty slots
first;    // 10
second;   // 20
head;     // 1
tail;     // [2, 3]
third;    // 3

let a = 1;
let b = 2;
[a, b] = [b, a];                    // swap two variables
a;        // 2
b;        // 1
```

### In function parameters

```js
function show({ name, age = 18 }) {
  return `${name} (${age})`;
}
show({ name: 'Asha' });   // 'Asha (18)'
```

### Spread (`...`) expands, rest (`...`) collects

```js
const a = [1, 2];
const b = [3, 4];
[...a, ...b];        // [1, 2, 3, 4]   merge arrays
[...a, 99];          // [1, 2, 99]     copy and add
Math.max(...a);      // 2              pass array items as arguments
[...'hey'];          // ['h', 'e', 'y']

const base = { x: 1, y: 2 };
const updated = { ...base, y: 5, z: 9 };   // copy, then override or add
updated;             // { x: 1, y: 5, z: 9 }
base;                // { x: 1, y: 2 }   (unchanged)
```

Spread makes a shallow copy. Nested objects are still shared.

## 13. Arrays: every method

An array is an ordered list. Indexes start at 0.

### Creating and reading

```js
const nums = [1, 2, 3];
nums.length;                                  // 3
nums[0];                                      // 1
nums[nums.length - 1];                        // 3   (last item)
nums[5];                                      // undefined   (no error)
Array.isArray(nums);                          // true
Array.isArray('abc');                         // false
Array.of(7, 8);                               // [7, 8]
Array.from('abc');                            // ['a', 'b', 'c']
Array.from({ length: 3 }, (_, i) => i * 2);   // [0, 2, 4]
Array.from(new Set([1, 1, 2]));               // [1, 2]
new Array(3).fill(0);                         // [0, 0, 0]
```

### Add and remove at the ends (these change the array)

```js
const arr = ['b', 'c'];
arr.push('d');       // 3     adds to the end, returns the new length
arr.pop();           // 'd'   removes from the end, returns the removed item
arr.unshift('a');    // 3     adds to the start, returns the new length
arr.shift();         // 'a'   removes from the start, returns the removed item
arr;                 // ['b', 'c']
```

### `splice`: add, remove or replace anywhere (changes the array)

`splice(start, deleteCount, ...itemsToAdd)` returns an array of the removed items.

```js
const letters = ['a', 'b', 'c', 'd', 'e'];
letters.splice(1, 2);             // ['b', 'c']   removed 2 items from index 1
letters;                          // ['a', 'd', 'e']
letters.splice(1, 0, 'x', 'y');   // []           removed nothing, inserted 2 items
letters;                          // ['a', 'x', 'y', 'd', 'e']
letters.splice(2, 1, 'Z');        // ['y']        replaced 1 item
letters;                          // ['a', 'x', 'Z', 'd', 'e']
```

### `sort`, `reverse`, `fill`, `copyWithin` (these change the array)

```js
const fruits = ['mango', 'apple', 'banana'];
fruits.sort();                        // ['apple', 'banana', 'mango']

const scores = [10, 9, 1, 100];
scores.sort();                        // [1, 10, 100, 9]   default sort compares as text
scores.sort((a, b) => a - b);         // [1, 9, 10, 100]   ascending
scores.sort((a, b) => b - a);         // [100, 10, 9, 1]   descending
scores.reverse();                     // [1, 9, 10, 100]

const people = [{ name: 'Ravi', age: 30 }, { name: 'Asha', age: 25 }];
people.sort((a, b) => a.age - b.age);
people.map(p => p.name);              // ['Asha', 'Ravi']
people.sort((a, b) => b.name.localeCompare(a.name));
people.map(p => p.name);              // ['Ravi', 'Asha']

[1, 2, 3, 4].fill(0);                 // [0, 0, 0, 0]
[1, 2, 3, 4].fill(9, 1, 3);           // [1, 9, 9, 4]      fill(value, start, end)
[1, 2, 3, 4, 5].copyWithin(0, 3);     // [4, 5, 3, 4, 5]   copy items from index 3 to index 0
```

The compare function `(a, b)` returns a negative number to put `a` first, a positive
number to put `b` first, and 0 to keep the order.

### Copying versions that do not change the array

```js
const original = [3, 1, 2];
original.toSorted((a, b) => a - b);   // [1, 2, 3]
original.toReversed();                // [2, 1, 3]
original.toSpliced(0, 1);             // [1, 2]
original.with(0, 99);                 // [99, 1, 2]   replace one index
original;                             // [3, 1, 2]    (unchanged)
```

These are newer methods. In React state, use these instead of `sort`, `reverse` and
`splice`.

### Read, slice and combine (do not change the array)

```js
const items = ['a', 'b', 'c', 'd'];
items.at(0);                 // 'a'
items.at(-1);                // 'd'   (negative counts from the end)
items.slice(1, 3);           // ['b', 'c']   (end index is not included)
items.slice(2);              // ['c', 'd']
items.slice(-2);             // ['c', 'd']
items.slice();               // ['a', 'b', 'c', 'd']   (shallow copy)
items.concat(['e'], 'f');    // ['a', 'b', 'c', 'd', 'e', 'f']
items.join('-');             // 'a-b-c-d'
items.join('');              // 'abcd'
items.toString();            // 'a,b,c,d'
[1234.5, 6789].toLocaleString('en-US');   // '1,234.5,6,789'   (each item formatted for the locale)
items;                       // ['a', 'b', 'c', 'd']   (unchanged)
```

### Search

```js
const list = [5, 12, 8, 12, 20];
list.indexOf(12);                    // 1    first index, or -1
list.lastIndexOf(12);                // 3    last index, or -1
list.indexOf(99);                    // -1
list.includes(8);                    // true
list.find(n => n > 10);              // 12   first item that passes the test
list.findIndex(n => n > 10);         // 1
list.findLast(n => n > 10);          // 20   searches from the end
list.findLastIndex(n => n > 10);     // 4
list.find(n => n > 100);             // undefined
[NaN].includes(NaN);                 // true
[NaN].indexOf(NaN);                  // -1   (indexOf uses ===)

const users = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }];
users.find(u => u.id === 2);               // { id: 2, name: 'Ravi' }
users.findIndex(u => u.id === 2);          // 1
users.includes({ id: 1, name: 'Asha' });   // false   (a different object, compared by reference)
```

Use `indexOf` and `includes` for primitives. Use `find` and `findIndex` for objects.

### Test

```js
const ages = [18, 25, 30];
ages.some(a => a > 28);      // true    at least one passes
ages.every(a => a >= 18);    // true    all pass
ages.every(a => a > 20);     // false
[].some(a => a > 1);         // false
[].every(a => a > 1);        // true    (true for an empty array)
```

### Loop and transform

The callback receives `(item, index, array)`.

```js
const nums = [1, 2, 3, 4];
nums.forEach((n, index) => console.log(index, n));   // 0 1 1 2 2 3 3 4
nums.map(n => n * 2);                        // [2, 4, 6, 8]   new array, same length
nums.map((n, index) => n * index);           // [0, 2, 6, 12]
nums.filter(n => n % 2 === 0);               // [2, 4]         only items that pass
nums.reduce((sum, n) => sum + n, 0);         // 10             combine into one value
nums.reduceRight((acc, n) => acc + n, '');   // '4321'         same, from right to left
[1, [2, [3, [4]]]].flat();                   // [1, 2, [3, [4]]]   one level by default
[1, [2, [3, [4]]]].flat(Infinity);           // [1, 2, 3, 4]
['a b', 'c'].flatMap(s => s.split(' '));     // ['a', 'b', 'c']    map, then flat one level
nums;                                        // [1, 2, 3, 4]   (unchanged)
```

`forEach` returns `undefined`, and you cannot `break` out of it. Use `for...of` if you
need to stop early.

### `reduce` step by step

`reduce(callback, startValue)` carries one value (the accumulator) through the array.
Whatever the callback returns becomes the accumulator for the next item.

`[1, 2, 3, 4].reduce((sum, n) => sum + n, 0)`:

| Step | `sum` (accumulator) | `n` | Returns |
|---|---|---|---|
| 1 | 0 (start value) | 1 | 1 |
| 2 | 1 | 2 | 3 |
| 3 | 3 | 3 | 6 |
| 4 | 6 | 4 | 10 |

Always pass a start value. Without it, `reduce` on an empty array throws a TypeError.

```js
const fruits = ['apple', 'mango', 'apple'];
const counts = fruits.reduce((acc, fruit) => {
  acc[fruit] = (acc[fruit] ?? 0) + 1;
  return acc;                           // forgetting this makes acc undefined
}, {});
counts;   // { apple: 2, mango: 1 }

const numbers = [1, 2, 3, 4, 5, 6];
const { even, odd } = numbers.reduce((acc, num) => {
  acc[num % 2 === 0 ? 'even' : 'odd'].push(num);
  return acc;
}, { even: [], odd: [] });
even;     // [2, 4, 6]
odd;      // [1, 3, 5]
```

### Iterators: `keys`, `values`, `entries`

These return an iterator, so spread them or use `for...of`.

```js
const letters = ['a', 'b'];
[...letters.keys()];       // [0, 1]
[...letters.values()];     // ['a', 'b']
[...letters.entries()];    // [[0, 'a'], [1, 'b']]
for (const [index, letter] of letters.entries()) console.log(index, letter);   // 0 a 1 b
```

### All array methods in one table

| Method | What it does | Returns | Changes the array |
|---|---|---|---|
| `Array.isArray(x)` | Checks if `x` is an array | Boolean | No |
| `Array.of(...items)` | Makes an array from its arguments | New array | No |
| `Array.from(x, mapFn)` | Makes an array from an iterable or array-like | New array | No |
| `Array.fromAsync(x)` | Same as `Array.from` for async sources (newer) | Promise of an array | No |
| `push(...items)` | Adds to the end | New length | Yes |
| `pop()` | Removes the last item | Removed item | Yes |
| `unshift(...items)` | Adds to the start | New length | Yes |
| `shift()` | Removes the first item | Removed item | Yes |
| `splice(start, count, ...items)` | Removes, inserts or replaces | Array of removed items | Yes |
| `sort(compareFn)` | Sorts in place | The same array | Yes |
| `reverse()` | Reverses in place | The same array | Yes |
| `fill(value, start, end)` | Overwrites items with one value | The same array | Yes |
| `copyWithin(target, start, end)` | Copies part of the array onto itself | The same array | Yes |
| `toSorted(compareFn)` | Sorted copy | New array | No |
| `toReversed()` | Reversed copy | New array | No |
| `toSpliced(start, count, ...items)` | Spliced copy | New array | No |
| `with(index, value)` | Copy with one index replaced | New array | No |
| `at(index)` | Item at index, negative counts from the end | Item | No |
| `slice(start, end)` | Copies a section | New array | No |
| `concat(...arrays)` | Joins arrays | New array | No |
| `join(separator)` | Joins items into text | String | No |
| `toString()` | Same as `join(',')` | String | No |
| `toLocaleString()` | Joins items formatted for a locale | String | No |
| `indexOf(x)` | First index of `x` | Index or -1 | No |
| `lastIndexOf(x)` | Last index of `x` | Index or -1 | No |
| `includes(x)` | Checks if `x` is present | Boolean | No |
| `find(fn)` | First item that passes | Item or `undefined` | No |
| `findIndex(fn)` | Index of the first item that passes | Index or -1 | No |
| `findLast(fn)` | Last item that passes | Item or `undefined` | No |
| `findLastIndex(fn)` | Index of the last item that passes | Index or -1 | No |
| `some(fn)` | Does at least one item pass | Boolean | No |
| `every(fn)` | Do all items pass | Boolean | No |
| `forEach(fn)` | Runs `fn` for each item | `undefined` | No |
| `map(fn)` | Transforms each item | New array, same length | No |
| `filter(fn)` | Keeps items that pass | New array | No |
| `reduce(fn, start)` | Combines items, left to right | One value | No |
| `reduceRight(fn, start)` | Combines items, right to left | One value | No |
| `flat(depth)` | Flattens nested arrays | New array | No |
| `flatMap(fn)` | `map`, then `flat` one level | New array | No |
| `keys()` | Indexes | Iterator | No |
| `values()` | Items | Iterator | No |
| `entries()` | `[index, item]` pairs | Iterator | No |

The nine methods that change the array are `push`, `pop`, `shift`, `unshift`, `splice`,
`sort`, `reverse`, `fill` and `copyWithin`.

### Commonly confused pairs

| Pair | Difference |
|---|---|
| `map` vs `forEach` | `map` returns a new array. `forEach` returns nothing and is only for side effects. |
| `slice` vs `splice` | `slice` copies a section and leaves the array alone. `splice` removes or inserts and changes the array. |
| `find` vs `filter` | `find` returns the first matching item. `filter` returns an array of all matches. |
| `indexOf` vs `findIndex` | `indexOf` takes a value. `findIndex` takes a test function. |
| `includes` vs `some` | `includes` takes a value. `some` takes a test function. |
| `sort` vs `toSorted` | `sort` changes the array. `toSorted` returns a sorted copy. |
| `push` vs `concat` | `push` changes the array. `concat` returns a new one. |

### Common recipes

```js
const nums = [3, 1, 4, 1, 5];
nums.reduce((a, b) => a + b, 0);                // 14               sum
Math.max(...nums);                              // 5                largest
[...new Set(nums)];                             // [3, 1, 4, 5]     remove duplicates
nums.filter((n, i) => nums.indexOf(n) === i);   // [3, 1, 4, 5]     remove duplicates, older way
nums.toSorted((a, b) => a - b);                 // [1, 1, 3, 4, 5]  sorted copy
[...nums].reverse();                            // [5, 1, 4, 1, 3]  reversed copy
nums.at(-1);                                    // 5                last item

const orders = [
  { id: 1, amount: 500, paid: true },
  { id: 2, amount: 200, paid: false },
  { id: 3, amount: 300, paid: true },
];
const paidTotal = orders
  .filter(order => order.paid)
  .map(order => order.amount)
  .reduce((sum, amount) => sum + amount, 0);
paidTotal;                                      // 800              chaining

const people = [
  { name: 'A', city: 'Pune' },
  { name: 'B', city: 'Delhi' },
  { name: 'C', city: 'Pune' },
];
const byCity = Object.groupBy(people, person => person.city);
Object.keys(byCity);                            // ['Pune', 'Delhi']
byCity.Pune.length;                             // 2                group by a property

const list = [1, 2, 3];
list.length = 1;                                // shortening length removes items
list;                                           // [1]
```

More on collections, including complexity, is in
[06 — Control flow and collections](06-control-flow-and-collections.md).

## 14. Map and Set

- **Map**: key-value pairs like an object, but keys can be any type and `size` is built in.
- **Set**: a list of unique values.

```js
const map = new Map();
map.set('a', 1).set('b', 2);
map.get('a');           // 1
map.has('z');           // false
map.size;               // 2
map.delete('a');        // true
[...map.keys()];        // ['b']

const set = new Set([1, 2, 2, 3]);
set.size;               // 3
set.has(2);             // true
set.add(4);
set.delete(1);          // true
[...set];               // [2, 3, 4]
```

## 15. Prototypes and classes

### Prototypes

Every object has a hidden link to another object called its prototype. When you read a
property that the object does not have, JavaScript looks on the prototype, then on the
prototype's prototype, and so on. This is the **prototype chain**. It is how `[1, 2].map`
works: `map` lives on `Array.prototype`, not on each array.

```js
const animal = {
  eats: true,
  describe() {
    return `${this.name} eats: ${this.eats}`;
  },
};
const dog = Object.create(animal);        // dog's prototype is animal
dog.name = 'Tommy';
dog.eats;                                 // true   (found on the prototype)
dog.describe();                           // 'Tommy eats: true'
Object.hasOwn(dog, 'eats');               // false  (not dog's own property)
Object.getPrototypeOf(dog) === animal;    // true
```

### Classes

A class is a cleaner way to write the same prototype setup.

```js
class Animal {
  constructor(name) {       // runs when you call new Animal(...)
    this.name = name;
  }
  speak() {                 // stored once on Animal.prototype
    return `${this.name} makes a sound`;
  }
  static create(name) {     // called on the class, not on an instance
    return new Animal(name);
  }
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name);            // must call the parent constructor before using this
    this.breed = breed;
  }
  speak() {                 // overrides the parent method
    return `${super.speak()} - woof`;
  }
}

const d = new Dog('Tommy', 'Lab');
d.speak();                    // 'Tommy makes a sound - woof'
d.breed;                      // 'Lab'
d instanceof Dog;             // true
d instanceof Animal;          // true
Animal.create('Cat').name;    // 'Cat'
typeof Animal;                // 'function'   (a class is a function underneath)
```

### Private fields, getters and setters

```js
class Account {
  #balance = 0;                    // private: only usable inside the class
  deposit(amount) {
    this.#balance += amount;
    return this;                   // returning this allows chaining
  }
  get balance() {                  // read like a property: acc.balance
    return this.#balance;
  }
}
const acc = new Account();
acc.deposit(100).deposit(50);
acc.balance;                       // 150
```

### What `new` does

1. Creates a new empty object.
2. Links its prototype to `Class.prototype`.
3. Runs the constructor with `this` set to the new object.
4. Returns the object.

More detail: [08 — Prototypes, classes and OOP](08-prototypes-classes-and-oop.md).

## 16. Asynchronous JavaScript

JavaScript runs one thing at a time on a single thread. Slow work such as timers and
network requests is handed to the browser, and your code carries on. When the slow work
finishes, a function you supplied is run.

```js
console.log('1 start');
setTimeout(() => console.log('2 timer done'), 0);
console.log('3 end');
// Output order: 1 start, 3 end, 2 timer done
```

### Callbacks

The oldest style: pass a function to be called when the work is done.

```js
function loadUser(id, callback) {
  setTimeout(() => callback({ id, name: 'Asha' }), 10);
}
loadUser(1, user => console.log(user.name));   // logs Asha after 10ms
```

When each step depends on the previous one, callbacks nest deeper and deeper. This is
called callback hell, and promises were added to fix it.

### Promises

A promise is an object that represents a value that will arrive later. It has three
states: `pending`, then either `fulfilled` (with a value) or `rejected` (with an error).
Once settled, it never changes again.

```js
function getUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) resolve({ id, name: 'Asha' });
      else reject(new Error('Invalid id'));
    }, 10);
  });
}

getUser(1)
  .then(user => user.name)                      // the return value goes to the next then
  .then(name => console.log(name))              // Asha
  .catch(error => console.log(error.message))   // runs if any step above fails
  .finally(() => console.log('done'));          // done   (runs either way)
```

### `async` and `await`

Cleaner syntax over promises. An `async` function always returns a promise. `await`
pauses that function until the promise settles, without blocking the rest of the program.

```js
function getUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id > 0) resolve({ id, name: 'Asha' });
      else reject(new Error('Invalid id'));
    }, 10);
  });
}

async function showUser(id) {
  try {
    const user = await getUser(id);
    console.log(user.name);
  } catch (error) {
    console.log(error.message);
  }
}
showUser(1);    // logs Asha
showUser(-1);   // logs Invalid id
```

### Running promises together

```js
const fast = new Promise(resolve => setTimeout(() => resolve('fast'), 10));
const slow = new Promise(resolve => setTimeout(() => resolve('slow'), 30));
const fail = Promise.reject(new Error('boom'));

Promise.all([fast, slow]).then(result => console.log(result));              // ['fast', 'slow']
Promise.all([fast, fail]).catch(error => console.log(error.message));       // boom
Promise.allSettled([fast, fail]).then(r => console.log(r.map(x => x.status)));   // ['fulfilled', 'rejected']
Promise.race([fast, slow]).then(result => console.log(result));             // fast
Promise.any([fail, slow]).then(result => console.log(result));              // slow
```

| Method | Resolves when | Rejects when |
|---|---|---|
| `Promise.all` | All succeed (array of results) | Any one fails |
| `Promise.allSettled` | All finish (array of status objects) | Never |
| `Promise.race` | The first one settles, success or failure | The first one to settle is a failure |
| `Promise.any` | The first one succeeds | All fail |

### Sequential vs parallel

```js
const wait = (ms, value) => new Promise(resolve => setTimeout(() => resolve(value), ms));

async function sequential() {
  const a = await wait(20, 'a');   // waits 20ms
  const b = await wait(20, 'b');   // then another 20ms: about 40ms in total
  return [a, b];
}

async function parallel() {
  return Promise.all([wait(20, 'a'), wait(20, 'b')]);   // both start together: about 20ms
}

sequential().then(result => console.log(result));   // ['a', 'b']
parallel().then(result => console.log(result));     // ['a', 'b']
```

### The event loop

1. Run all synchronous code on the call stack.
2. Run all microtasks: promise `.then` callbacks and code after `await`.
3. Run one macrotask: a `setTimeout` callback or an event handler. Then go back to step 2.

```js
console.log('1 sync');
setTimeout(() => console.log('2 timeout'), 0);
Promise.resolve().then(() => console.log('3 promise'));
console.log('4 sync');
// Output order: 1 sync, 4 sync, 3 promise, 2 timeout
```

```js
async function run() {
  console.log('A');
  await null;
  console.log('C');   // everything after await runs later, as a microtask
}
run();
console.log('B');
// Output order: A, B, C
```

More puzzles: [04 — Event loop and scheduling](04-event-loop-and-scheduling.md).

### Timers

```js
const timeoutId = setTimeout(() => console.log('never runs'), 50);
clearTimeout(timeoutId);                 // cancel before it fires

let ticks = 0;
const intervalId = setInterval(() => {   // repeats every 10ms
  ticks++;
  console.log('tick', ticks);
  if (ticks === 3) clearInterval(intervalId);
}, 10);
```

### `fetch`

```js
async function loadUsers() {
  try {
    const response = await fetch('https://api.example.com/users');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);   // fetch does not reject on 404 or 500
    return await response.json();
  } catch (error) {
    console.error('Request failed:', error.message);
    return [];
  }
}
```

More detail: [09 — Asynchronous JavaScript](09-async-javascript.md).

## 17. Error handling

```js
function divide(a, b) {
  if (b === 0) throw new Error('Cannot divide by zero');
  return a / b;
}

try {
  divide(4, 0);
  console.log('not reached');
} catch (error) {
  console.log(error.name);       // Error
  console.log(error.message);    // Cannot divide by zero
} finally {
  console.log('always runs');    // cleanup goes here
}
```

| Error type | Typical cause |
|---|---|
| `ReferenceError` | Using a variable that does not exist, or a `let` before its line |
| `TypeError` | Calling something that is not a function, reading a property of `undefined` |
| `SyntaxError` | Invalid code, or invalid text passed to `JSON.parse` |
| `RangeError` | A value outside the allowed range, such as `new Array(-1)` or infinite recursion |

### Custom errors

```js
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

try {
  throw new ValidationError('Email is required');
} catch (error) {
  console.log(error instanceof ValidationError);   // true
  console.log(error.name, error.message);          // ValidationError Email is required
}
```

`try...catch` only catches errors from code that runs inside it at that moment. For
promises, use `await` inside `try`, or `.catch()`.

## 18. Modules

Each file is a module with its own scope. Nothing is shared unless you export it.

```js
// math.js
export const PI = 3.14;                 // named export
export function add(a, b) {
  return a + b;
}
export default function multiply(a, b) {   // one default export per file
  return a * b;
}
```

```js
// app.js
import multiply, { PI, add } from './math.js';   // default without braces, named with braces
import { add as sum } from './math.js';          // rename
import * as math from './math.js';               // everything as one object
const lazy = await import('./math.js');          // dynamic import: loads on demand, returns a promise
```

Imports are hoisted, modules are always in strict mode, and a module runs only once even
if it is imported in many files.

## 19. DOM and events

The DOM is the browser's tree of objects that represents the page. JavaScript reads and
changes it. This code runs in a browser, not in Node.

### Find, change, create

```js
const title = document.querySelector('h1');          // first match for a CSS selector
const items = document.querySelectorAll('.item');    // all matches (a NodeList)
const form = document.getElementById('signup');

title.textContent = 'New title';       // change text
title.classList.add('highlight');      // add a CSS class
title.classList.toggle('active');      // add if missing, remove if present
title.style.color = 'red';             // inline style
title.setAttribute('data-id', '42');   // set an attribute

const li = document.createElement('li');
li.textContent = 'New item';
document.querySelector('ul').append(li);   // add to the page
li.remove();                               // remove from the page
```

### Events

```js
const button = document.querySelector('#save');

function handleClick(event) {
  console.log(event.target);          // the element that was actually clicked
  console.log(event.currentTarget);   // the element the listener is attached to
}
button.addEventListener('click', handleClick);
button.removeEventListener('click', handleClick);   // needs the same function reference

document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();             // stop the default action (page reload)
});
```

### Bubbling, capturing and delegation

When you click an element, the event travels in three phases:

1. **Capturing**: from `window` down to the target.
2. **Target**: on the clicked element.
3. **Bubbling**: back up through every parent. Listeners run in this phase by default.

- `event.stopPropagation()` stops the event from travelling further.
- `event.preventDefault()` stops the browser's default action. It does not stop bubbling.

**Event delegation** uses bubbling: put one listener on a parent instead of one on every
child. It also works for children added later.

```js
document.querySelector('ul').addEventListener('click', event => {
  const li = event.target.closest('li');   // find the list item that was clicked
  if (!li) return;
  console.log('Clicked', li.textContent);
});
```

More detail: [12 — DOM, events and vanilla components](12-dom-events-and-vanilla-components.md).

## 20. Interview checks

Answer each aloud in under a minute.

1. What are the differences between `var`, `let` and `const`?
2. Why is `typeof null` `'object'`? How do you check for an array?
3. Why is `{ a: 1 } === { a: 1 }` false? How would you compare two objects by content?
4. List the falsy values. What do `'5' + 1` and `'5' - 1` give, and why?
5. `==` vs `===`? `||` vs `??`?
6. What is hoisting? What is the temporal dead zone?
7. What is a closure? Why does the `var` loop with `setTimeout` print `3 3 3`?
8. How is `this` decided? How do arrow functions differ?
9. `call` vs `apply` vs `bind`?
10. Which array methods change the original array?
11. `map` vs `forEach`? `slice` vs `splice`? `find` vs `filter`?
12. Why does `[10, 9, 1].sort()` give `[1, 10, 9]`?
13. Explain `reduce` with an example.
14. Shallow copy vs deep copy?
15. What is the prototype chain? What does `new` do?
16. What is a promise? `Promise.all` vs `Promise.allSettled`?
17. Predict the output order of `console.log`, `setTimeout` and `Promise.then`, and explain why.
18. What is event bubbling? What is event delegation?

Next: [01 — How the web works](01-how-the-web-works.md)
