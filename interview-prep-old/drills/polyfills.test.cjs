'use strict';

/**
 * Dependency-free REFERENCE regression suite, not starter implementation tests.
 * Run from this directory: node --test polyfills.test.cjs
 * Node 20.11+ recommended for Date/setTimeout mock timers (tested on Node 24).
 * node:test exits nonzero on assertion failures. No swallowed reference failures.
 * Starter smoke checks separately report expected unfinished TODOs, not passes.
 * Tests use direct methods, isolated child-process prototype installation, mock
 * clocks and manually settled promises. No network, dependencies or wall-clock
 * timing assertions. These are scoped regressions, not native conformance tests.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const r = require('./polyfills.solutions.js');
const array = (name, receiver, ...args) => Reflect.apply(r.arrayMethods[name], receiver, args);
const func = (name, target, ...args) => Reflect.apply(r.functionMethods[name], target, args);
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};
// Drain known promise-chain work without real timers or polling for completion.
const microtasks = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const clock = t => t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });

describe('Harness boundaries (NOT starter correctness verification)', () => {
  test('imports are silent and do not modify Array/Function prototypes', () => {
    const script = `
      const assert = require('node:assert/strict');
      const beforeA = Object.getOwnPropertyDescriptors(Array.prototype);
      const beforeF = Object.getOwnPropertyDescriptors(Function.prototype);
      require('./polyfills.js'); require('./polyfills.solutions.js');
      assert.deepStrictEqual(Object.getOwnPropertyDescriptors(Array.prototype), beforeA);
      assert.deepStrictEqual(Object.getOwnPropertyDescriptors(Function.prototype), beforeF);
    `;
    const child = spawnSync(process.execPath, ['-e', script], { cwd: __dirname, encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout, '');
  });

  test('starter reports smoke passes, expected TODOs and failures separately', () => {
    const child = spawnSync(process.execPath, [path.join(__dirname, 'polyfills.js')], { encoding: 'utf8' });
    // Permit students to complete/change exercises without requiring TODOs to stay.
    // This verifies reporting and exit status, NOT that student answers are right.
    const summary = child.stdout.match(/(\d+) passed; (\d+) expected incomplete; (\d+) failed/);
    assert.ok(summary, child.stderr || child.stdout);
    const [passed, incomplete, failed] = summary.slice(1).map(Number);
    assert.equal(passed + incomplete + failed, 11);
    assert.equal(child.status, failed ? 1 : 0, child.stderr);
    assert.equal((child.stdout.match(/^PASS /gm) || []).length, passed);
    assert.equal((child.stdout.match(/^TODO \(expected incomplete\)/gm) || []).length, incomplete);
    assert.match(child.stdout, /does not verify your starter implementations/);
  });

  test('explicit local installation is nonenumerable and refuses collisions', () => {
    const child = spawnSync(process.execPath, ['-e', `
      'use strict';
      const assert = require('node:assert/strict');
      const r = require('./polyfills.solutions.js');
      r.installLocalMethods();
      assert.deepStrictEqual([1, 2].myMap(x => x * 2), [2, 4]);
      assert.equal((function () { return this; }).myCall(7), 7);
      assert.equal(Object.getOwnPropertyDescriptor(Array.prototype, 'myMap').enumerable, false);
      assert.throws(() => r.installLocalMethods(), /Refusing/);
    `], { cwd: __dirname, encoding: 'utf8' });
    assert.equal(child.status, 0, child.stderr);
  });
});

describe('Reference: array drills (ordinary arrays only)', () => {
  test('map preserves holes, callback arguments and thisArg', () => {
    const input = [, 2, , 4];
    const context = { factor: 3 };
    const visits = [];
    const out = array('myMap', input, function (value, i, source) {
      assert.equal(this, context);
      assert.equal(source, input);
      visits.push(i);
      return value * this.factor;
    }, context);
    assert.deepEqual(out, [, 6, , 12]);
    assert.deepEqual(visits, [1, 3]);
  });

  test('map/filter/reduce snapshot length and observe deletions', () => {
    for (const name of ['myMap', 'myFilter', 'myReduce']) {
      const input = [1, 2, 3];
      const visited = [];
      const cb = (...args) => {
        const i = args[name === 'myReduce' ? 2 : 1];
        visited.push(i);
        if (i === 0) { input.push(4); delete input[1]; }
        return name === 'myReduce' ? args[0] + args[1] : true;
      };
      if (name === 'myReduce') array(name, input, cb, 0);
      else array(name, input, cb);
      assert.deepEqual(visited, [0, 2], name);
    }
  });

  test('filter skips holes and retains the value read before callback mutation', () => {
    const context = {};
    const input = [, 2, 3, 4];
    assert.deepEqual(array('myFilter', input, function (value, i, source) {
      assert.equal(this, context);
      source[i] = 99;
      return value % 2 === 0;
    }, context), [2, 4]);
  });

  test('reduce seeds from first PRESENT element, skips holes and validates callback', () => {
    assert.equal(array('myReduce', [, , 5, , 7], (a, b) => a + b), 12);
    assert.equal(array('myReduce', [, 5, ,], () => assert.fail('callback not needed')), 5);
    assert.throws(() => array('myReduce', new Array(3), (a, b) => a + b), TypeError);
    assert.throws(() => array('myReduce', [], (a, b) => a + b), TypeError);
    assert.equal(array('myReduce', [], () => 0, undefined), undefined);
    assert.equal(array('myReduce', new Array(3), () => 0, 8), 8);
    assert.equal(array('myReduce', [4], (acc, value) => {
      assert.equal(acc, undefined);
      return value;
    }, undefined), 4);
    for (const method of ['myMap', 'myFilter', 'myReduce']) {
      assert.throws(() => array(method, [], null), TypeError);
      assert.throws(() => array(method, null, x => x), TypeError);
      assert.throws(() => array(method, { length: 0 }, x => x), TypeError);
    }
  });

  test('reduce callback receives undefined this and original array/index', () => {
    const input = [, 2, , 3];
    const visits = [];
    assert.equal(array('myReduce', input, function (acc, value, index, source) {
      assert.equal(this, undefined);
      assert.equal(source, input);
      visits.push(index);
      return acc + value;
    }, 1), 6);
    assert.deepEqual(visits, [1, 3]);
  });

  test('inherited indexed values are visited without mutating global prototypes', () => {
    const input = new Array(3);
    const prototype = Object.create(Array.prototype);
    Object.defineProperty(prototype, '1', { value: 8 });
    Object.setPrototypeOf(input, prototype);
    assert.deepEqual(array('myMap', input, x => x + 1), [, 9, ,]);
    assert.deepEqual(array('myFilter', input, () => true), [8]);
    assert.equal(array('myReduce', input, (a, b) => a + b), 8);
    assert.deepEqual(array('myFlat', input), [8]);
  });

  test('flat agrees with native on scoped depth conversions and sparse nesting', () => {
    const input = [, 1, [, 2, [, 3]], ,];
    for (const depth of [undefined, 0, -1, -Infinity, NaN, 0.9, 1.9, 2.9, Infinity, '2', null, { valueOf: () => 1.5 }]) {
      assert.deepEqual(array('myFlat', input, depth), input.flat(depth), String(depth));
    }
    const nested = input[2];
    assert.equal(array('myFlat', input, 0)[1], nested);
    assert.throws(() => array('myFlat', input, Symbol()), TypeError);
    assert.throws(() => array('myFlat', input, 1n), TypeError);
  });
});

describe('Reference: native function delegates (not hand-written full polyfills)', () => {
  test('call/apply preserve strict null, undefined, primitive and frozen this', () => {
    function receiver(...args) { return [this, args]; }
    const frozen = Object.freeze({ x: 1 });
    for (const value of [null, undefined, 0, false, 'text', 2n, Symbol('s'), frozen]) {
      assert.deepEqual(func('myCall', receiver, value, 1, 2), [value, [1, 2]]);
      assert.deepEqual(func('myApply', receiver, value, { 0: 1, 1: 2, length: 2 }), [value, [1, 2]]);
    }
    assert.deepEqual(Reflect.ownKeys(frozen), ['x']);
  });

  test('sloppy functions retain native boxing/global receiver behavior', () => {
    const sloppy = Function('return this');
    assert.equal(func('myCall', sloppy, null), globalThis);
    assert.equal(func('myApply', sloppy, undefined), globalThis);
    assert.equal(func('myCall', sloppy, 5).valueOf(), 5);
  });

  test('apply handles nullish and array-like arguments; rejects primitive argument lists', () => {
    const count = (...args) => args;
    assert.deepEqual(func('myApply', count, null, null), []);
    assert.deepEqual(func('myApply', count, null), []);
    assert.deepEqual(func('myApply', count, null, { 0: 'a', 2: 'c', length: 3 }), ['a', undefined, 'c']);
    assert.deepEqual(func('myApply', count, null, new Set([1, 2])), []);
    assert.throws(() => func('myApply', count, null, 'ab'), TypeError);
    assert.throws(() => func('myCall', {}, null), TypeError);
  });

  test('delegate exceptions propagate without touching the receiver', () => {
    const receiver = Object.freeze({});
    const error = new Error('target');
    const target = () => { throw error; };
    for (const method of ['myCall', 'myApply']) assert.throws(() => func(method, target, receiver), e => e === error);
    assert.deepEqual(Reflect.ownKeys(receiver), []);
  });

  test('bind ordinary calls preserve bound this/args, metadata, and fake-instance calls', () => {
    function add(a, b) { return this.base + a + b; }
    const bound = func('myBind', add, Object.freeze({ base: 10 }), 2);
    assert.equal(bound(3), 15);
    assert.equal(Reflect.apply(bound, Object.create(add.prototype), [4]), 16);
    assert.equal(bound.name, 'bound add');
    assert.equal(bound.length, 1);
    assert.equal(Object.hasOwn(bound, 'prototype'), false);
    assert.throws(() => func('myBind', null, {}), TypeError);
  });

  test('bound constructors/classes use new semantics, instanceof and explicit return values', () => {
    const ignored = {};
    class Point { constructor(x, y) { this.x = x; this.y = y; this.target = new.target; } }
    const Bound = func('myBind', Point, ignored, 2);
    const point = new Bound(3);
    assert.equal(point.x, 2);
    assert.equal(point.y, 3);
    assert.equal(point.target, Point);
    assert.ok(point instanceof Point);
    assert.ok(point instanceof Bound);
    assert.equal(Object.getPrototypeOf(point), Point.prototype);
    assert.deepEqual(ignored, {});
    class Alternate {}
    const alternate = Reflect.construct(Bound, [4], Alternate);
    assert.equal(Object.getPrototypeOf(alternate), Alternate.prototype);
    assert.equal(alternate.target, Alternate);
    assert.throws(() => Bound(3), TypeError);
    const returned = {};
    function ReturnsObject() { return returned; }
    assert.equal(new (func('myBind', ReturnsObject, null))(), returned);
    function ReturnsPrimitive() { this.ok = true; return 4; }
    assert.equal(new (func('myBind', ReturnsPrimitive, null))().ok, true);
  });

  test('binding arrows does not make them constructable', () => {
    const bound = func('myBind', (a, b) => a + b, {}, 2);
    assert.equal(bound(3), 5);
    assert.throws(() => new bound(3), TypeError);
  });
});

describe('Reference: promises and concurrency', () => {
  test('all preserves input order, adopts thenables, supports iterables/empty/sparse input', async () => {
    const first = deferred();
    const result = r.myPromiseAll([first.promise, 2, { then: resolve => resolve(3) }]);
    first.resolve(1);
    assert.deepEqual(await result, [1, 2, 3]);
    assert.deepEqual(await r.myPromiseAll([]), []);
    assert.deepEqual(await r.myPromiseAll(new Set([1, 2])), [1, 2]);
    assert.deepEqual(await r.myPromiseAll(new Array(2)), [undefined, undefined]);
  });

  test('all rejects without waiting for a pending input', async () => {
    const error = new Error('reject');
    await assert.rejects(r.myPromiseAll([new Promise(() => {}), Promise.reject(error)]), e => e === error);
  });

  test('allSettled retains order and both outcomes including thenable errors', async () => {
    const error = new Error('then getter');
    const bad = { get then() { throw error; } };
    assert.deepEqual(await r.myPromiseAllSettled([Promise.resolve(1), bad, 3]), [
      { status: 'fulfilled', value: 1 }, { status: 'rejected', reason: error }, { status: 'fulfilled', value: 3 },
    ]);
    assert.deepEqual(await r.myPromiseAllSettled([]), []);
  });

  test('race resolves/rejects with first settlement and empty race stays pending', async () => {
    assert.equal(await r.myPromiseRace([4, Promise.resolve(5)]), 4);
    const error = new Error('race');
    await assert.rejects(r.myPromiseRace([Promise.reject(error), new Promise(() => {})]), e => e === error);
    let settled = false;
    r.myPromiseRace([]).then(() => { settled = true; }, () => { settled = true; });
    await microtasks();
    assert.equal(settled, false);
  });

  test('combinator invalid iterables/throwing iterators become rejections, not sync throws', async () => {
    const error = new Error('iterator');
    const bad = { *[Symbol.iterator]() { throw error; } };
    for (const fn of [r.myPromiseAll, r.myPromiseAllSettled, r.myPromiseRace]) {
      for (const value of [null, undefined, 3, {}]) {
        let result;
        assert.doesNotThrow(() => { result = fn(value); });
        await assert.rejects(result, TypeError);
      }
      await assert.rejects(fn(bad), e => e === error);
    }
  });

  test('promisify preserves this, first callback and synchronous error semantics', async () => {
    const object = { base: 5, run: r.promisify(function (value, cb) { cb(null, this.base + value); cb(null, 99); }) };
    assert.equal(await object.run(2), 7);
    const error = new Error('callback');
    await assert.rejects(r.promisify(cb => cb(error))(), e => e === error);
    await assert.rejects(r.promisify(() => { throw error; })(), e => e === error);
    assert.equal(await r.promisify(cb => { cb(null, 8); throw error; })(), 8);
  });

  test('iterator failure still observes previously yielded rejected promises', async () => {
    const yielded = new Error('yielded rejection');
    const iteration = new Error('iteration failure');
    for (const fn of [r.myPromiseAll, r.myPromiseAllSettled, r.myPromiseRace]) {
      function* broken() { yield Promise.reject(yielded); throw iteration; }
      await assert.rejects(fn(broken()), e => e === iteration);
    }
    // node:test also fails the suite on any ensuing unhandledRejection.
    await microtasks();
  });

  test('retry handles sync throws, async rejections and plain values with bounded attempts', async t => {
    clock(t);
    t.mock.method(Math, 'random', () => 0.5);
    let attempts = 0;
    const error = new Error('retry');
    const result = r.retry(() => {
      attempts++;
      if (attempts === 1) throw error;
      if (attempts === 2) return Promise.reject(error);
      return 42;
    }, { retries: 2, baseDelay: 10 });
    assert.equal(attempts, 1);
    t.mock.timers.tick(14);
    await microtasks();
    assert.equal(attempts, 1);
    t.mock.timers.tick(1); // 10 + 0.5 * 10
    await microtasks();
    assert.equal(attempts, 2);
    t.mock.timers.tick(24);
    await microtasks();
    assert.equal(attempts, 2);
    t.mock.timers.tick(1); // 20 + 0.5 * 10
    assert.equal(await result, 42);
    assert.equal(attempts, 3);
  });

  test('retry final rejection and option validation are promise rejections', async () => {
    const error = new Error('final');
    let count = 0;
    await assert.rejects(r.retry(() => { count++; throw error; }, { retries: 0 }), e => e === error);
    assert.equal(count, 1);
    assert.equal(await r.retry(() => 7), 7);
    for (const retries of [-1, 0.5, NaN, Infinity, '2']) await assert.rejects(r.retry(() => 1, { retries }), RangeError);
    for (const baseDelay of [-1, Infinity, NaN, '0']) await assert.rejects(r.retry(() => 1, { baseDelay }), RangeError);
    await assert.rejects(r.retry(null), TypeError);
  });

  test('retry exhaustion performs exactly retries + 1 attempts, then rejects', async t => {
    clock(t);
    const error = new Error('exhausted');
    let attempts = 0;
    const result = r.retry(() => { attempts++; return Promise.reject(error); }, { retries: 2, baseDelay: 0 });
    const rejection = assert.rejects(result, e => e === error);
    await microtasks();
    for (let i = 0; i < 2; i++) { t.mock.timers.tick(1); await microtasks(); }
    await rejection;
    assert.equal(attempts, 3);
  });

  test('pool enforces concurrency and result order using manually settled tasks', async () => {
    const gates = Array.from({ length: 4 }, deferred);
    let active = 0, peak = 0;
    const started = [];
    const result = r.promisePool(gates.map((gate, index) => async () => {
      started.push(index);
      peak = Math.max(peak, ++active);
      const value = await gate.promise;
      active--;
      return value;
    }), 2);
    assert.deepEqual(started, [0, 1]);
    gates[1].resolve('b');
    await microtasks();
    assert.deepEqual(started, [0, 1, 2]);
    gates[2].resolve('c');
    await microtasks();
    assert.deepEqual(started, [0, 1, 2, 3]);
    gates[3].resolve('d');
    gates[0].resolve('a');
    assert.deepEqual(await result, ['a', 'b', 'c', 'd']);
    assert.equal(peak, 2);
    assert.equal(active, 0);
    assert.deepEqual(await r.promisePool([() => 1, () => 2], 10), [1, 2]);
    assert.deepEqual(await r.promisePool([], 1), []);
  });

  test('pool rejects invalid limits and tasks before scheduling anything', async () => {
    for (const limit of [0, -1, 1.5, NaN, Infinity, '2', undefined]) {
      await assert.rejects(r.promisePool([], limit), RangeError);
      await assert.rejects(r.promisePool([() => assert.fail('must not start')], limit), RangeError);
    }
    await assert.rejects(r.promisePool(null, 1), TypeError);
    await assert.rejects(r.promisePool(new Array(2), 1), TypeError);
    await assert.rejects(r.promisePool([() => assert.fail('must validate all first'), null], 1), TypeError);
  });

  test('pool handles sync errors and stops new work after observed async rejection', async () => {
    const error = new Error('pool');
    let started = 0;
    await assert.rejects(r.promisePool([() => { throw error; }, () => { started++; }], 2), e => e === error);
    assert.equal(started, 0);
    const first = deferred(), second = deferred();
    const result = r.promisePool([() => first.promise, () => second.promise, () => { started++; }], 2);
    const rejection = assert.rejects(result, e => e === error);
    first.reject(error);
    await rejection;
    second.resolve(1); // in-flight work is not cancelled
    await microtasks();
    assert.equal(started, 0);
  });
});

describe('Reference: deterministic timing', () => {
  test('debounce trailing uses latest args/this, resets wait and supports cancel', t => {
    clock(t);
    const calls = [];
    const fn = r.debounce(function (v) { calls.push([this.id, v]); }, 20);
    fn.call({ id: 'a' }, 1);
    t.mock.timers.tick(10);
    fn.call({ id: 'b' }, 2);
    t.mock.timers.tick(19);
    assert.deepEqual(calls, []);
    t.mock.timers.tick(1);
    assert.deepEqual(calls, [['b', 2]]);
    fn.call({ id: 'c' }, 3);
    fn.cancel();
    t.mock.timers.tick(30);
    assert.equal(calls.length, 1);
  });

  test('debounce leading/trailing avoids duplicate single calls and emits burst tail', t => {
    clock(t);
    const calls = [];
    const fn = r.debounce(v => calls.push(v), 10, { leading: true });
    fn(1);
    assert.deepEqual(calls, [1]);
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1]);
    fn(2); fn(3); fn(4);
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1, 2, 4]);
    fn(5); fn.cancel(); fn(6);
    assert.deepEqual(calls, [1, 2, 4, 5, 6]);
  });

  test('debounce leading-only and both-disabled modes', t => {
    clock(t);
    const calls = [];
    const leading = r.debounce(v => calls.push(v), 10, { leading: true, trailing: false });
    leading(1); leading(2);
    const disabled = r.debounce(() => assert.fail('disabled'), 10, { leading: false, trailing: false });
    disabled();
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1]);
    leading(3);
    assert.deepEqual(calls, [1, 3]);
  });

  test('debounce trailing reentrancy does not discard a newly queued call', t => {
    clock(t);
    const calls = [];
    const fn = r.debounce(value => { calls.push(value); if (value === 1) fn(2); }, 10);
    fn(1);
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1]);
    t.mock.timers.tick(10);
    assert.deepEqual(calls, [1, 2]);
  });

  test('throttle leads at epoch zero and trailing uses LATEST receiver, not timer creator', t => {
    clock(t);
    const calls = [];
    const fn = r.throttle(function (v) { calls.push([this.id, v]); }, 20);
    fn.call({ id: 'first' }, 1);
    assert.deepEqual(calls, [['first', 1]]);
    t.mock.timers.tick(5);
    fn.call({ id: 'timer creator' }, 2);
    t.mock.timers.tick(5);
    fn.call({ id: 'latest' }, 3);
    t.mock.timers.tick(9);
    assert.equal(calls.length, 1);
    t.mock.timers.tick(1);
    assert.deepEqual(calls, [['first', 1], ['latest', 3]]);
    t.mock.timers.tick(30);
    fn.call({ id: 'idle' }, 4);
    assert.deepEqual(calls, [['first', 1], ['latest', 3], ['idle', 4]]);
    t.mock.timers.tick(100);
    assert.equal(calls.length, 3);
  });

  test('zero wait throttle invokes immediately and invalid timer inputs throw', t => {
    clock(t);
    let count = 0;
    const fn = r.throttle(() => count++, 0);
    fn(); fn();
    assert.equal(count, 2);
    for (const wrapper of [r.debounce, r.throttle]) {
      assert.throws(() => wrapper(null, 1), TypeError);
      for (const wait of [-1, NaN, Infinity, '1', 2147483648]) assert.throws(() => wrapper(() => {}, wait), RangeError);
    }
  });
});

describe('Reference: scoped graph clone/equality', () => {
  test('clone preserves cycles and shared Date/Map/Set/key references', () => {
    const date = new Date('2020-01-01T00:00:00Z');
    const key = { id: 1 };
    const source = { date, again: date, key, map: new Map(), set: new Set() };
    source.self = source;
    source.map.set(key, date);
    source.map.set(source.map, source);
    source.set.add(key); source.set.add(source.set); source.set.add(source);
    const clone = r.deepClone(source);
    assert.notEqual(clone, source);
    assert.equal(clone.self, clone);
    assert.notEqual(clone.date, date);
    assert.equal(clone.date, clone.again);
    assert.equal(clone.map.get(clone.key), clone.date);
    assert.equal(clone.map.get(clone.map), clone);
    assert.ok(clone.set.has(clone.key));
    assert.ok(clone.set.has(clone.set));
    assert.ok(clone.set.has(clone));
    assert.ok(r.deepEqual(source, clone));
    clone.key.id = 2;
    assert.equal(key.id, 1);
    assert.equal(r.deepEqual(source, clone), false);
  });

  test('clone retains sparse array length, enumerable symbols and null prototypes', () => {
    const symbol = Symbol('data');
    const value = Object.create(null);
    value.array = new Array(5);
    value.array[1] = { x: 2 };
    value[symbol] = value.array;
    const clone = r.deepClone(value);
    assert.equal(Object.getPrototypeOf(clone), null);
    assert.equal(clone.array.length, 5);
    assert.equal(0 in clone.array, false);
    assert.equal(4 in clone.array, false);
    assert.equal(clone[symbol], clone.array);
    assert.notEqual(clone.array[1], value.array[1]);
    assert.ok(r.deepEqual(value, clone));
  });

  test('own __proto__ is cloned as data without prototype mutation', () => {
    const source = JSON.parse('{"__proto__":{"polluted":true},"value":1}');
    const clone = r.deepClone(source);
    assert.equal(Object.getPrototypeOf(clone), Object.prototype);
    assert.ok(Object.hasOwn(clone, '__proto__'));
    assert.deepEqual(clone.__proto__, { polluted: true });
    assert.equal({}.polluted, undefined);
    assert.ok(r.deepEqual(source, clone));
  });

  test('Object.is leaves, dates, holes and object kinds are distinguished', () => {
    assert.equal(r.deepEqual(NaN, NaN), true);
    assert.equal(r.deepEqual(0, -0), false);
    assert.equal(r.deepEqual(null, {}), false);
    assert.equal(r.deepEqual(new Date(1), new Date(1)), true);
    assert.equal(r.deepEqual(new Date(1), new Date(2)), false);
    assert.equal(r.deepEqual(new Date(NaN), new Date(NaN)), true);
    assert.equal(r.deepEqual(new Date(0), {}), false);
    assert.equal(r.deepEqual([], {}), false);
    assert.equal(r.deepEqual([], new Array(2)), false);
    assert.equal(r.deepEqual([undefined], new Array(1)), false);
    assert.equal(r.deepEqual({}, Object.create(null)), false);
    assert.equal(r.deepEqual({ a: 1, b: 2 }, { b: 2, a: 1 }), true);
    const fn = () => {};
    assert.equal(r.deepClone(fn), fn);
    assert.equal(r.deepEqual(fn, fn), true);
    assert.equal(r.deepEqual(fn, () => {}), false);
    assert.ok(Number.isNaN(r.deepClone(new Date(NaN)).getTime()));
  });

  test('equality compares map/set content AND insertion order, not empty own-key lists', () => {
    assert.equal(r.deepEqual(new Map([['a', 1]]), new Map([['a', 2]])), false);
    assert.equal(r.deepEqual(new Map(), new Set()), false);
    assert.equal(r.deepEqual(new Set([1]), new Set([2])), false);
    assert.equal(r.deepEqual(new Set([1, 2]), new Set([2, 1])), false);
    assert.equal(r.deepEqual(new Map([['a', 1], ['b', 2]]), new Map([['b', 2], ['a', 1]])), false);
    assert.equal(r.deepEqual(new Map([[{ x: 1 }, { y: 2 }]]), new Map([[{ x: 1 }, { y: 2 }]])), true);
    assert.equal(r.deepEqual(new Set([{ x: 1 }]), new Set([{ x: 1 }])), true);
  });

  test('cycles terminate and equality enforces bidirectional shared-reference topology', () => {
    const a = {}, b = {};
    a.self = a; b.self = b;
    assert.ok(r.deepEqual(a, b));
    const child = {};
    assert.equal(r.deepEqual({ a: child, b: child }, { a: {}, b: {} }), false);
    assert.equal(r.deepEqual({ a: {}, b: {} }, { a: child, b: child }), false);
    const twoCycle = { self: {} }; twoCycle.self.self = twoCycle;
    assert.equal(r.deepEqual(a, twoCycle), false);
    // A same-identity subtree cannot bypass graph correspondence checks.
    const shared = { x: child };
    assert.equal(r.deepEqual({ shared, child }, { shared, child: {} }), false);
    const date = new Date(0);
    assert.equal(r.deepEqual([date, date], [new Date(0), new Date(0)]), false);
  });

  test('symbols are compared; ignored properties and unsupported values match documented scope', () => {
    const symbol = Symbol('s');
    assert.equal(r.deepEqual({ [symbol]: 1 }, { [symbol]: 2 }), false);
    const hidden = Object.defineProperty({}, 'hidden', { value: 3 });
    assert.deepEqual(r.deepClone(hidden), {});
    assert.equal(r.deepEqual(hidden, {}), true);
    const date = new Date(1); date.extra = 2;
    assert.equal(r.deepClone(date).extra, undefined);
    assert.equal(r.deepEqual(date, new Date(1)), true);
    class Custom {}
    for (const value of [/x/g, new Uint8Array(2), new Custom(), new WeakMap(), new Number(2)]) {
      assert.throws(() => r.deepClone(value), TypeError);
      assert.throws(() => r.deepEqual(value, value), TypeError);
    }
    let reads = 0;
    const accessor = Object.defineProperty({}, 'x', { enumerable: true, get() { reads++; return 1; } });
    assert.throws(() => r.deepClone(accessor), /Accessors/);
    assert.throws(() => r.deepEqual(accessor, accessor), /Accessors/);
    assert.equal(reads, 0);
  });
});

describe('Reference: remaining educational helpers', () => {
  test('deepGet supported paths, fallback, null and empty path', () => {
    const value = { a: { b: [{ c: 7 }], nil: null, missing: undefined } };
    assert.equal(r.deepGet(value, 'a.b[0].c', 1), 7);
    assert.equal(r.deepGet(value, 'a.b[1].c', 1), 1);
    assert.equal(r.deepGet(value, 'a.nil', 1), null);
    assert.equal(r.deepGet(value, 'a.missing', 1), 1);
    assert.equal(r.deepGet(value, ''), value);
  });

  test('flattenObject plain trees, arrays/date leaves, empty objects, prefixes, safe keys', () => {
    const date = new Date(0);
    assert.deepEqual(r.flattenObject({ a: { b: 1 }, list: [2], date, empty: {} }), {
      'a.b': 1, list: [2], date, empty: {},
    });
    assert.deepEqual(r.flattenObject({ a: 1 }, 'root'), { 'root.a': 1 });
    const proto = r.flattenObject(JSON.parse('{"__proto__":5}'));
    assert.equal(Object.getPrototypeOf(proto), Object.prototype);
    assert.equal(Object.hasOwn(proto, '__proto__'), true);
    assert.equal(proto.__proto__, 5);
    const circular = {}; circular.self = circular;
    assert.throws(() => r.flattenObject(circular), /cycles/);
    assert.throws(() => r.flattenObject({ 'a.b': 1 }), /dotted/);
    assert.throws(() => r.flattenObject({ '': 1 }), /Empty/);
    const child = { x: 1 };
    assert.deepEqual(r.flattenObject({ a: child, b: child }), { 'a.x': 1, 'b.x': 1 });
  });

  test('curry fixed arity/this, pipe and compose including identity cases', () => {
    const add = r.curry(function (a, b, c) { return this.base + a + b + c; });
    assert.equal(add.call({ base: 10 }, 1)(2)(3), 16);
    assert.equal(add.call({ base: 10 }, 1, 2)(3), 16);
    assert.equal(r.curry(() => 9)(), 9);
    assert.equal(r.pipe(x => x + 1, x => x * 2)(3), 8);
    assert.equal(r.compose(x => x + 1, x => x * 2)(3), 7);
    assert.equal(r.pipe()(3), 3);
    assert.equal(r.compose()(3), 3);
  });

  test('memoize caches falsy/undefined results, supports custom keys, and retries sync throws', () => {
    let calls = 0;
    const cached = r.memoize(() => { calls++; return undefined; });
    assert.equal(cached('a'), undefined); cached('a'); cached('b');
    assert.equal(calls, 2);
    const identity = r.memoize(value => ({ value }), value => value);
    const key = {};
    assert.equal(identity(key), identity(key));
    assert.notEqual(identity({}), identity({}));
    let attempts = 0;
    const flaky = r.memoize(() => { if (++attempts === 1) throw new Error('try'); return 4; });
    assert.throws(() => flaky(), /try/);
    assert.equal(flaky(), 4); assert.equal(flaky(), 4);
    assert.equal(attempts, 2);
  });

  test('memoize promise cache retains a rejection (no automatic retry)', async () => {
    const error = new Error('cached rejection');
    const memo = r.memoize(() => Promise.reject(error));
    const first = memo();
    assert.equal(memo(), first);
    await assert.rejects(first, e => e === error);
    assert.equal(memo(), first);
  });

  test('once caches first result/this and rethrows cached sync errors including undefined', () => {
    let count = 0;
    const fn = r.once(function (n) { count++; return this.base + n; });
    assert.equal(fn.call({ base: 2 }, 3), 5);
    assert.equal(fn.call({ base: 100 }, 3), 5);
    assert.equal(count, 1);
    for (const error of [new Error('once'), undefined]) {
      let attempts = 0;
      const failing = r.once(() => { attempts++; throw error; });
      for (let i = 0; i < 2; i++) {
        let threw = false;
        try { failing(); } catch (caught) { threw = true; assert.equal(caught, error); }
        assert.equal(threw, true);
      }
      assert.equal(attempts, 1);
    }
  });

  test('once reentrancy and asynchronous rejection are cached', async () => {
    let fn;
    fn = r.once(() => { assert.equal(fn(), undefined); return 1; });
    assert.equal(fn(), 1);
    const error = new Error('once async');
    const asyncOnce = r.once(() => Promise.reject(error));
    const result = asyncOnce();
    assert.equal(asyncOnce(), result);
    await assert.rejects(result, e => e === error);
  });

  test('emitter on/off/unsubscribe, duplicate deduplication and snapshot dispatch', () => {
    const emitter = new r.EventEmitter();
    const calls = [];
    const second = value => calls.push(['second', value]);
    emitter.on('event', value => { calls.push(['first', value]); emitter.off('event', second); });
    const off = emitter.on('event', second);
    emitter.on('event', second);
    emitter.emit('event', 1);
    emitter.emit('event', 2);
    assert.deepEqual(calls, [['first', 1], ['second', 1], ['first', 2]]);
    off(); off();
    emitter.emit('unknown');
    assert.throws(() => emitter.on('event', null), TypeError);
  });

  test('emitter once runs at most once even with earlier-listener recursion/stale snapshots', () => {
    const emitter = new r.EventEmitter();
    let nested = false, calls = 0;
    emitter.on('event', () => { if (!nested) { nested = true; emitter.emit('event'); } });
    emitter.once('event', () => { calls++; emitter.emit('event'); });
    emitter.emit('event'); emitter.emit('event');
    assert.equal(calls, 1);
    const cancel = emitter.once('other', () => assert.fail('cancelled'));
    cancel(); emitter.emit('other');
    const error = new Error('listener');
    emitter.once('throws', () => { throw error; });
    assert.throws(() => emitter.emit('throws'), e => e === error);
    assert.doesNotThrow(() => emitter.emit('throws'));
  });

  test('LRU refreshes recency, overwrites, evicts, handles zero and invalid capacity', () => {
    const cache = new r.LRUCache(2);
    cache.put('a', 1); cache.put('b', 2);
    assert.equal(cache.get('a'), 1);
    cache.put('c', 3);
    assert.equal(cache.get('b'), -1);
    cache.put('a', 4); cache.put('d', undefined);
    assert.equal(cache.get('c'), -1);
    assert.equal(cache.get('a'), 4);
    assert.equal(cache.get('d'), undefined);
    const empty = new r.LRUCache(0); empty.put('x', 1);
    assert.equal(empty.get('x'), -1);
    for (const capacity of [-1, NaN, Infinity, 0.5, '2']) assert.throws(() => new r.LRUCache(capacity), RangeError);
  });
});