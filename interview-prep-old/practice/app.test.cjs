'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const api = require('./questions.js');

test('leaving a running dashboard pauses consistently before back/forward cache restoration', () => {
  const elements = new Map();
  const lifecycle = new Map();
  const timers = new Map();
  let now = 0;
  let nextId = 0;
  function element() {
    return {
      value: '', textContent: '', hidden: false, events: new Map(),
      addEventListener(name, handler) { this.events.set(name, handler); },
      setAttribute() {}, append() {}, focus() {}, scrollIntoView() {}
    };
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  get('duration').value = '60';
  get('scope').value = 'all';
  const sandbox = {
    window: { InterviewPrep: api, addEventListener: (name, fn) => lifecycle.set(name, fn) },
    document: { getElementById: get, createElement: element, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem() {} },
    Date: class extends Date { static now() { return now; } },
    setInterval(fn) { const id = ++nextId; timers.set(id, fn); return id; },
    clearInterval(id) { timers.delete(id); },
    setTimeout, URL, Blob
  };
  sandbox.window.InterviewPrep = { ...api, remainingSeconds: deadline => api.remainingSeconds(deadline, now) };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'), sandbox);
  get('start-timer').events.get('click')();
  assert.equal(timers.size, 1);
  now = 10000;
  lifecycle.get('pagehide')({ persisted: true });
  assert.equal(timers.size, 0);
  assert.equal(get('clock').textContent, '59:50');
  assert.equal(get('start-timer').textContent, 'Resume timer');
  assert.match(get('timer-status').textContent, /paused while leaving/);
  now = 120000;
  get('start-timer').events.get('click')();
  assert.equal(timers.size, 1);
  assert.equal(get('start-timer').textContent, 'Pause timer');
  now += 1000;
  [...timers.values()][0]();
  assert.equal(get('clock').textContent, '59:49');
});