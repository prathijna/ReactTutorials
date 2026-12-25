# 08 — Prototypes, inheritance, classes and OOP

## 1. The prototype chain

Every object has a hidden link, `[[Prototype]]`, to another object (or `null`).
When you read a property that the object doesn't have, the engine walks up this chain.

```js
const animal = { eats: true, describe() { return `eats: ${this.eats}`; } };
const rabbit = Object.create(animal);   // rabbit.[[Prototype]] = animal
rabbit.jumps = true;

rabbit.jumps;        // own property
rabbit.eats;         // found on animal
rabbit.describe();   // "eats: true" — `this` is still rabbit
rabbit.toString;     // found on Object.prototype
Object.getPrototypeOf(rabbit) === animal; // true
```

```mermaid
flowchart LR
  r[rabbit<br/>jumps] -->|"[[Prototype]]"| a[animal<br/>eats, describe]
  a -->|"[[Prototype]]"| op[Object.prototype<br/>toString, hasOwnProperty]
  op -->|"[[Prototype]]"| n[null]
```

- **Reads** walk the chain. **Writes** create/overwrite an own property on the object
  itself (unless a setter is found up the chain).
- `obj.__proto__` is a legacy accessor for `[[Prototype]]`. Use
  `Object.getPrototypeOf` / `Object.create`.

### `prototype` vs `[[Prototype]]` (the confusing part)

- `[[Prototype]]` — exists on **every object**: "who do I inherit from?"
- `.prototype` — a normal property that exists on **constructor functions and
  classes**: "what will objects created with `new` inherit from?"

```js
function User(name) { this.name = name; }
User.prototype.hello = function () { return `Hi ${this.name}`; };

const u = new User('Asha');
Object.getPrototypeOf(u) === User.prototype;            // true
Object.getPrototypeOf(User) === Function.prototype;     // true — User is itself a function
User.prototype.constructor === User;                    // true
```

```mermaid
flowchart LR
  u[u instance<br/>name] -->|"[[Prototype]]"| UP[User.prototype<br/>hello, constructor]
  UP -->|"[[Prototype]]"| OP[Object.prototype]
  U[User function] -->|.prototype| UP
  U -->|"[[Prototype]]"| FP[Function.prototype<br/>call, apply, bind]
```

Methods on the prototype are **shared** (one copy in memory); properties set in the
constructor are **per instance**.

## 2. What `new` does

1. Create an empty object whose `[[Prototype]]` is `Constructor.prototype`.
2. Call the constructor with `this` bound to that object.
3. If the constructor returns an **object**, use it; otherwise return the new object.

```js
function myNew(Constructor, ...args) {
  const obj = Object.create(Constructor.prototype);
  const result = Constructor.apply(obj, args);
  const isObject = result !== null && (typeof result === 'object' || typeof result === 'function');
  return isObject ? result : obj;
}

const u2 = myNew(User, 'Ravi');
u2.hello(); // "Hi Ravi"
```

## 3. Inheritance without classes (how `extends` works underneath)

```js
function Animal(name) {
  this.name = name;
}
Animal.prototype.speak = function () {
  return `${this.name} makes a sound`;
};

function Dog(name, breed) {
  Animal.call(this, name);          // "super(name)": run parent constructor on this
  this.breed = breed;
}
Dog.prototype = Object.create(Animal.prototype); // link prototypes
Dog.prototype.constructor = Dog;                 // repair constructor reference
Dog.prototype.speak = function () {              // override (polymorphism)
  return `${Animal.prototype.speak.call(this)} — woof`;
};

new Dog('Rex', 'lab').speak(); // "Rex makes a sound — woof"
```

## 4. Classes (syntax over prototypes)

```js
class Account {
  static #count = 0;            // private static field
  static bank = 'HSBC';         // public static field
  #balance = 0;                 // private instance field (truly private)
  owner;                        // public instance field

  constructor(owner, opening = 0) {
    this.owner = owner;
    this.#balance = opening;
    Account.#count++;
  }

  get balance() { return this.#balance; }   // getter on the prototype

  deposit(amount) {                          // method on Account.prototype
    if (amount <= 0) throw new RangeError('Amount must be positive');
    this.#balance += amount;
    return this;                             // enables chaining
  }

  static count() { return Account.#count; } // called on the class, not instances
}

class SavingsAccount extends Account {
  constructor(owner, opening, rate) {
    super(owner, opening);                   // must run before using `this`
    this.rate = rate;
  }

  addInterest() {
    return this.deposit(this.balance * this.rate);
  }

  deposit(amount) {                          // override + call parent
    console.log('Saving', amount);
    return super.deposit(amount);
  }
}

const s = new SavingsAccount('Asha', 1000, 0.05);
s.addInterest().balance;   // 1050
s instanceof Account;      // true
// s.#balance              // SyntaxError outside the class
```

What classes give you beyond the old pattern:

| Feature | Notes |
|---|---|
| Methods are non-enumerable | Don't show up in `for...in` |
| Always strict mode | `this` is `undefined` in detached calls |
| Must be called with `new` | Calling `Account()` throws |
| TDZ | Class declarations are hoisted but uninitialized |
| `#private` fields/methods | Real privacy, checked by the engine (`#x in obj` to brand-check) |
| `static` members and `static {}` blocks | Class-level data/initialization |
| `super.method()` / `super()` | Parent access |

### Method vs arrow-function field

```js
class Button {
  label = 'Save';
  handleClickMethod() { return this.label; }     // on prototype, shared, `this` can be lost
  handleClickArrow = () => this.label;           // per-instance copy, `this` always bound
}

const b = new Button();
const { handleClickMethod, handleClickArrow } = b;
handleClickArrow();   // "Save"
// handleClickMethod(); // TypeError: cannot read 'label' of undefined
```

Arrow fields cost one function per instance and can't be called via `super` in a
subclass; methods are shared and overridable. Bind in the constructor or use arrow
fields when passing methods as callbacks.

## 5. `instanceof` and type checks

`a instanceof B` walks `a`'s prototype chain looking for `B.prototype`.

```js
function myInstanceOf(obj, Constructor) {
  if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) return false;
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (proto === Constructor.prototype) return true;
    proto = Object.getPrototypeOf(proto);
  }
  return false;
}
```

`instanceof` fails across realms (iframes, workers) because each realm has its own
`Array.prototype` — that's why `Array.isArray` exists.

## 6. Custom errors (extending built-ins)

```js
class HttpError extends Error {
  constructor(status, message, options) {
    super(message, options);     // options.cause chains the original error
    this.name = 'HttpError';
    this.status = status;
  }
}

try {
  throw new HttpError(404, 'User not found', { cause: originalError });
} catch (err) {
  if (err instanceof HttpError && err.status === 404) showNotFound();
  else throw err;
}
```

## 7. The four pillars of OOP in JavaScript

| Pillar | In JS |
|---|---|
| **Encapsulation** | `#private` fields, closures, module scope |
| **Abstraction** | Expose a small public API (`deposit`), hide the details (`#balance`) |
| **Inheritance** | Prototype chain, `extends` |
| **Polymorphism** | Overriding methods; any object with the right method works ("duck typing") |

```js
// Polymorphism via a shared interface, no inheritance needed
const shapes = [
  { area: () => 3.14 * 2 * 2 },
  { area: () => 4 * 5 },
];
shapes.reduce((sum, s) => sum + s.area(), 0);
```

## 8. Composition over inheritance

Deep `extends` chains become rigid ("gorilla holding the banana and the whole
jungle"). Prefer composing small behaviors:

```js
const canFly = obj => ({ ...obj, fly: () => `${obj.name} flies` });
const canSwim = obj => ({ ...obj, swim: () => `${obj.name} swims` });

const duck = canSwim(canFly({ name: 'Duck' }));
duck.fly();  // "Duck flies"
duck.swim(); // "Duck swims"
```

In React this is the norm: components compose via `children`/props, and logic is
shared through **custom hooks**, not class inheritance.

## 9. SOLID in one line each (frontend flavor)

| Principle | Frontend meaning |
|---|---|
| **S**ingle responsibility | A component/hook does one job (fetching vs rendering separated) |
| **O**pen/closed | Extend via props/slots/composition, not by editing internals |
| **L**iskov substitution | A `PrimaryButton` works anywhere a `Button` works |
| **I**nterface segregation | Small, focused props; don't force consumers to pass unrelated props |
| **D**ependency inversion | Depend on abstractions — inject an API client so tests can pass a fake |

## 10. Interview checks

1. Explain the prototype chain with a diagram.
2. `prototype` vs `[[Prototype]]` vs `__proto__`?
3. Implement `new` and `instanceof`.
4. Write inheritance with constructor functions, then with `class`.
5. What does `super()` do, and why must it run before `this`?
6. How are `#private` fields different from `_underscore` convention or closures?
7. Method vs arrow class field — trade-offs?
8. Why does `instanceof Array` fail across iframes?
9. Composition vs inheritance — which and why in React?
10. Give the four OOP pillars with JS examples.

Previous: [07 — Functions and functional programming](07-functions-and-functional-programming.md) · Next: [09 — Asynchronous JavaScript](09-async-javascript.md)
