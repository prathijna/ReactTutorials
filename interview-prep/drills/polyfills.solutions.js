/**
 * Educational reference solutions; NOT specification-complete polyfills or
 * hardened production utilities. CommonJS import does not mutate prototypes.
 * Array drills support actual arrays (including holes), not species/subclasses
 * or generic array-like receivers. Iteration snapshots length, skips absent
 * indices, and observes inherited indices, like the corresponding native loop.
 * Function drills delegate to native intrinsics; no temporary receiver mutation.
 */
'use strict';

function arrayReceiver(value) {
  if (!Array.isArray(value)) throw new TypeError('Expected an array receiver');
  return value.length;
}

function callable(fn) {
  if (typeof fn !== 'function') throw new TypeError('Expected a function');
}

const arrayMethods = {};
const functionMethods = {};

/* --- Array ---------------------------------------------------------- */

arrayMethods.myMap = function (callback, thisArg) {
  const length = arrayReceiver(this);
  callable(callback);
  const out = new Array(length);
  for (let i = 0; i < length; i++) {
    if (i in this) out[i] = Reflect.apply(callback, thisArg, [this[i], i, this]);
  }
  return out;
};

arrayMethods.myFilter = function (callback, thisArg) {
  const length = arrayReceiver(this);
  callable(callback);
  const out = [];
  for (let i = 0; i < length; i++) {
    if (!(i in this)) continue;
    const value = this[i];
    if (Reflect.apply(callback, thisArg, [value, i, this])) out.push(value);
  }
  return out;
};

arrayMethods.myReduce = function (callback, initialValue) {
  const length = arrayReceiver(this);
  callable(callback);
  const hasInit = arguments.length > 1;
  let i = 0;
  let acc = initialValue;
  if (!hasInit) {
    while (i < length && !(i in this)) i++;
    if (i === length) throw new TypeError('Reduce of empty array with no initial value');
    acc = this[i++];
  }
  for (; i < length; i++) {
    if (i in this) acc = Reflect.apply(callback, undefined, [acc, this[i], i, this]);
  }
  return acc;
};

arrayMethods.myFlat = function (depth = 1) {
  arrayReceiver(this);
  const number = +depth;
  const levels = Number.isNaN(number) ? 0 : Math.max(0, Math.trunc(number));
  const out = [];
  // Recursive educational implementation: acyclic nesting, bounded stack depth.
  const visit = (array, remaining) => {
    const length = array.length;
    for (let i = 0; i < length; i++) {
      if (!(i in array)) continue;
      const item = array[i];
      if (Array.isArray(item) && remaining > 0) visit(item, remaining - 1);
      else out.push(item);
    }
  };
  visit(this, levels);
  return out;
};

/* --- Function ------------------------------------------------------- */

functionMethods.myCall = function (thisArg, ...args) {
  return Reflect.apply(this, thisArg, args);
};

functionMethods.myApply = function (thisArg, args) {
  // apply accepts array-like objects and null/undefined, not arbitrary iterables.
  return Reflect.apply(this, thisArg, args == null ? [] : args);
};

functionMethods.myBind = function (thisArg, ...boundArgs) {
  // Deliberate native delegate: ordinary wrappers cannot reproduce bound-function
  // construction, classes, non-constructable arrows, instanceof, name and length.
  return Reflect.apply(Function.prototype.bind, this, [thisArg, ...boundArgs]);
};

function installLocalMethods() {
  // Opt-in, disposable local exercise process ONLY. Never install on untrusted
  // prototypes or treat this as a production patch. Refuse existing properties.
  const entries = [[Array.prototype, arrayMethods], [Function.prototype, functionMethods]];
  for (const [prototype, methods] of entries) {
    for (const name of Object.keys(methods)) {
      if (name in prototype) throw new Error(`Refusing to overwrite ${name}`);
    }
  }
  for (const [prototype, methods] of entries) {
    for (const [name, value] of Object.entries(methods)) {
      Object.defineProperty(prototype, name, { value, configurable: true, writable: true });
    }
  }
}

/* --- Promises ------------------------------------------------------- */

// Finite synchronous iterables, standard Promise only: no subclass/species or
// specification-complete iterator semantics. Attach handlers as values arrive,
// so a later iterator error does not leave earlier rejected promises unobserved.
function myPromiseAll(promises) {
  return new Promise((resolve, reject) => {
    const results = [];
    let remaining = 1; // Sentinel accounts for iteration, including empty input.
    let index = 0;
    for (const p of promises) {
      const i = index++;
      remaining++;
      Promise.resolve(p).then(value => {
        results[i] = value;
        if (--remaining === 0) resolve(results);
      }, reject);
    }
    if (--remaining === 0) resolve(results);
  });
}

function myPromiseAllSettled(promises) {
  function* outcomes() {
    for (const p of promises) {
      yield Promise.resolve(p).then(
        value => ({ status: 'fulfilled', value }),
        reason => ({ status: 'rejected', reason }),
      );
    }
  }
  return myPromiseAll(outcomes());
}

function myPromiseRace(promises) {
  return new Promise((resolve, reject) => {
    for (const p of promises) Promise.resolve(p).then(resolve, reject);
  });
}

function promisify(fn) {
  callable(fn);
  // One success value; preserves call-site this; first callback settlement wins.
  return function (...args) {
    return new Promise((resolve, reject) => {
      Reflect.apply(fn, this, [...args, (err, data) => (err ? reject(err) : resolve(data))]);
    });
  };
}

async function retry(fn, { retries = 3, baseDelay = 100 } = {}) {
  callable(fn);
  if (!Number.isSafeInteger(retries) || retries < 0) throw new RangeError('Invalid retries');
  if (!Number.isFinite(baseDelay) || baseDelay < 0) throw new RangeError('Invalid baseDelay');
  // retries counts EXTRA attempts. Supports values, thenables, rejects and throws.
  // No cancellation; jitter in [0, baseDelay); cap at Node's timer maximum.
  for (let n = 0; ; n++) {
    try { return await fn(); } catch (err) {
      if (n >= retries) throw err;
      const delay = baseDelay === 0 ? 0 : Math.min(2147483647, baseDelay * 2 ** n + Math.random() * baseDelay);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

async function promisePool(tasks, limit) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer');
  if (!Array.isArray(tasks)) throw new TypeError('tasks must be an array');
  const queue = Array.from(tasks);
  queue.forEach(callable);
  const results = new Array(tasks.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < queue.length) {
      const i = next++;
      try { results[i] = await queue[i](); } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  // First observed error rejects; running tasks aren't cancelled, no new work starts.
  return Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker)).then(() => results);
}

/* --- Timing --------------------------------------------------------- */

function debounce(fn, wait, { leading = false, trailing = true } = {}) {
  validateTimer(fn, wait);
  let timer = null;
  let lastArgs = null;
  let lastThis;
  const debounced = function (...args) {
    lastArgs = args;
    lastThis = this;
    const callNow = leading && timer === null;
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      const pendingArgs = lastArgs;
      const pendingThis = lastThis;
      lastArgs = null;
      lastThis = undefined;
      if (trailing && pendingArgs) Reflect.apply(fn, pendingThis, pendingArgs);
    }, wait);
    if (callNow) {
      lastArgs = null;
      lastThis = undefined;
      Reflect.apply(fn, this, args);
    }
  };
  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
    lastArgs = null;
    lastThis = undefined;
  };
  return debounced;
}

function validateTimer(fn, wait) {
  callable(fn);
  if (!Number.isFinite(wait) || wait < 0 || wait > 2147483647) throw new RangeError('Invalid wait');
}

// Leading + latest trailing call; neither timing wrapper caches return values.
function throttle(fn, wait) {
  validateTimer(fn, wait);
  let lastCall = -Infinity;
  let timer = null;
  let lastArgs = null;
  let lastThis;
  const invoke = () => {
    const args = lastArgs;
    const receiver = lastThis;
    lastArgs = null;
    lastThis = undefined;
    lastCall = Date.now();
    Reflect.apply(fn, receiver, args);
  };
  return function (...args) {
    const now = Date.now();
    const remaining = wait - (now - lastCall);
    lastArgs = args;
    lastThis = this;
    if (remaining <= 0) {
      clearTimeout(timer);
      timer = null;
      invoke();
    } else if (timer === null) {
      timer = setTimeout(() => {
        timer = null;
        invoke();
      }, remaining);
    }
  };
}

/* --- Objects -------------------------------------------------------- */

/**
 * Clone/equal data contract (same-realm, non-proxy data): primitives and functions
 * (functions are opaque identity leaves); ordinary plain/null-prototype objects,
 * ordinary arrays, Date, Map, Set. No class instances, RegExp, typed arrays, etc.
 * Objects/arrays inspect own enumerable string AND symbol data properties only;
 * accessors there throw without invoking them. Nonenumerables/descriptors are
 * ignored (except array length); builtin custom properties are ignored entirely.
 * Cycles and sharing are preserved/compared. Equality uses Object.is for leaves
 * and date timestamps (invalid dates equal), distinguishes holes and prototypes,
 * and compares Map entries / Set values in INSERTION ORDER, not unordered matching.
 * Unsupported visited objects throw; this is a comparator, not a data validator
 * (a mismatch can short-circuit). Recursion depth is bounded by the JS stack.
 */
function dataKind(value) {
  const prototype = Object.getPrototypeOf(value);
  if (prototype === null || prototype === Object.prototype) return 'object';
  if (Array.isArray(value) && prototype === Array.prototype) return 'array';
  if (prototype === Date.prototype) return 'date';
  if (prototype === Map.prototype) return 'map';
  if (prototype === Set.prototype) return 'set';
  throw new TypeError('Unsupported object type');
}

function dataEntries(value) {
  return Reflect.ownKeys(value).flatMap(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor.enumerable) return [];
    if (!('value' in descriptor)) throw new TypeError('Accessors are unsupported');
    return [[key, descriptor.value]];
  });
}

function defineData(object, key, value) {
  Object.defineProperty(object, key, { value, enumerable: true, configurable: true, writable: true });
}

function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  const kind = dataKind(value);
  const out = kind === 'date' ? new Date(value.getTime())
    : kind === 'map' ? new Map()
    : kind === 'set' ? new Set()
    : kind === 'array' ? new Array(value.length)
    : Object.create(Object.getPrototypeOf(value));
  // Register ALL object types, including Date, before cloning child references.
  seen.set(value, out);
  if (kind === 'map') {
    for (const [k, v] of value) out.set(deepClone(k, seen), deepClone(v, seen));
  } else if (kind === 'set') {
    for (const v of value) out.add(deepClone(v, seen));
  } else if (kind !== 'date') {
    for (const [key, child] of dataEntries(value)) defineData(out, key, deepClone(child, seen));
  }
  return out;
}

function deepEqual(a, b) {
  const left = new WeakMap();
  const right = new WeakMap();
  const equal = (x, y) => {
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return Object.is(x, y);
    const kind = dataKind(x);
    if (kind !== dataKind(y) || Object.getPrototypeOf(x) !== Object.getPrototypeOf(y)) return false;
    if (left.has(x) || right.has(y)) return left.get(x) === y && right.get(y) === x;
    left.set(x, y);
    right.set(y, x);
    if (kind === 'date') return Object.is(x.getTime(), y.getTime());
    if (kind === 'map' || kind === 'set') {
      if (x.size !== y.size) return false;
      const other = y[Symbol.iterator]();
      for (const entry of x) {
        const match = other.next().value;
        if (kind === 'map' ? !(equal(entry[0], match[0]) && equal(entry[1], match[1])) : !equal(entry, match)) return false;
      }
      return true;
    }
    if (kind === 'array' && x.length !== y.length) return false;
    const xe = dataEntries(x);
    const ye = new Map(dataEntries(y));
    return xe.length === ye.size && xe.every(([key, value]) => ye.has(key) && equal(value, ye.get(key)));
  };
  return equal(a, b);
}

function deepGet(obj, path, fallback) {
  // Simple dot / unquoted word-or-index brackets only; no escaping/quoted keys.
  // Trusted objects only: inherited properties/getters may be read. Undefined
  // falls back, null is a value; empty path returns the input.
  const keys = String(path)
    .replace(/\[(\w+)\]/g, '.$1')
    .split('.')
    .filter(Boolean);
  let cur = obj;
  for (const k of keys) {
    if (cur == null) return fallback;
    cur = cur[k];
  }
  return cur === undefined ? fallback : cur;
}

function flattenObject(obj, prefix = '') {
  // Plain object tree, own enumerable nonempty string keys without dots. Arrays and
  // non-plain values are leaves; nested empty objects remain leaves. No escaping.
  const plain = value => value !== null && typeof value === 'object' &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
  if (!plain(obj)) throw new TypeError('Expected a plain object');
  const out = {};
  const ancestors = new WeakSet();
  const visit = (value, path) => {
    if (ancestors.has(value)) throw new TypeError('Cannot flatten cycles');
    ancestors.add(value);
    const entries = dataEntries(value).filter(([key]) => typeof key === 'string');
    if (entries.length === 0 && path) defineData(out, path, {});
    for (const [key, child] of entries) {
      if (!key || key.includes('.')) throw new TypeError('Empty or dotted keys are unsupported');
      const next = path ? `${path}.${key}` : key;
      if (plain(child)) visit(child, next);
      else defineData(out, next, child);
    }
    ancestors.delete(value);
  };
  visit(obj, prefix);
  return out;
}

/* --- Functional ----------------------------------------------------- */

function curry(fn) {
  // Fixed fn.length arity; no placeholders. First call's this is retained.
  return function curried(...args) {
    return args.length >= fn.length ? fn.apply(this, args) : (...rest) => curried.apply(this, [...args, ...rest]);
  };
}

const pipe = (...fns) => input => fns.reduce((acc, fn) => fn(acc), input);
const compose = (...fns) => input => fns.reduceRight((acc, fn) => fn(acc), input);

function memoize(fn, keyFn = (...a) => JSON.stringify(a)) {
  // Default key is for JSON-safe argument tuples only (collisions otherwise).
  // this is NOT part of the key; supply a suitable keyFn for a wider domain.
  // Cache values, including undefined/rejected promises; sync throws aren't cached.
  const cache = new Map();
  return function (...args) {
    const key = keyFn(...args);
    if (cache.has(key)) return cache.get(key);
    const value = fn.apply(this, args);
    cache.set(key, value);
    return value;
  };
}

function once(fn) {
  // At most one attempt, including throws; cache and rethrow the same sync error.
  // Reentrant invocation during the first call returns undefined.
  let called = false;
  let result;
  let failed = false;
  let error;
  return function (...args) {
    if (!called) {
      called = true;
      try { result = Reflect.apply(fn, this, args); } catch (err) {
        failed = true;
        error = err;
      }
    }
    if (failed) throw error;
    return result;
  };
}

/* --- Structures ----------------------------------------------------- */

class EventEmitter {
  // Synchronous insertion-order snapshot dispatch; duplicate on handlers dedupe.
  // off uses the registered function; once returns an unsubscribe function.
  // Listener errors propagate and stop that emit; no Node special error event.
  #listeners = new Map();

  on(event, handler) {
    callable(handler);
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  once(event, handler) {
    callable(handler);
    let active = true;
    const wrapped = (...args) => {
      // Guard stale snapshots when a prior listener emits recursively.
      if (!active) return;
      active = false;
      this.off(event, wrapped);
      handler(...args);
    };
    const off = this.on(event, wrapped);
    return () => { active = false; off(); };
  }

  off(event, handler) {
    this.#listeners.get(event)?.delete(handler);
    if (this.#listeners.get(event)?.size === 0) this.#listeners.delete(event);
  }

  emit(event, ...args) {
    // copy so handlers removing themselves don't mutate during iteration
    [...(this.#listeners.get(event) ?? [])].forEach(h => h(...args));
  }
}

class LRUCache {
  #map = new Map();

  constructor(capacity) {
    // Zero capacity is allowed. Treat capacity as fixed after construction.
    if (!Number.isSafeInteger(capacity) || capacity < 0) throw new RangeError('Invalid capacity');
    this.capacity = capacity;
  }

  get(key) {
    if (!this.#map.has(key)) return -1;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value); // move to most-recent
    return value;
  }

  put(key, value) {
    if (this.#map.has(key)) this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.capacity) {
      this.#map.delete(this.#map.keys().next().value); // evict least-recent
    }
  }
}

module.exports = {
  arrayMethods,
  functionMethods,
  installLocalMethods,
  myPromiseAll,
  myPromiseAllSettled,
  myPromiseRace,
  promisify,
  retry,
  promisePool,
  debounce,
  throttle,
  deepClone,
  deepEqual,
  deepGet,
  flattenObject,
  curry,
  pipe,
  compose,
  memoize,
  once,
  EventEmitter,
  LRUCache,
};
