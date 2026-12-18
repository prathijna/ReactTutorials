// Optional local verification; dependency roots are supplied, never installed.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Module = require('node:module');

async function main() {
  const roots = process.argv.slice(2).map(root => path.resolve(root));
  if (!roots.length) throw new Error('Supply existing dependency roots as arguments.');
  const resolve = name => require.resolve(name, { paths: roots });
  const ts = require(resolve('typescript'));
  const typesRoot = path.dirname(path.dirname(resolve('@types/react/package.json')));
  const options = {
    noEmit: true, strict: true, noUnusedLocals: true, noUnusedParameters: true,
    skipLibCheck: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
    moduleResolution: ts.ModuleResolutionKind.Node10, jsx: ts.JsxEmit.ReactJSX,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    types: ['react'], typeRoots: [typesRoot], baseUrl: __dirname,
    paths: { react: [path.join(typesRoot, 'react')], 'react/*': [path.join(typesRoot, 'react/*')] },
  };
  const reference = path.join(__dirname, '01-autocomplete/Autocomplete.solution.tsx');
  const files = fs.readdirSync(__dirname, { recursive: true })
    .filter(file => /\.tsx?$/.test(file)).map(file => path.join(__dirname, file));
  for (const [label, inputs] of [['reference', [reference]], ['all exercises', files]]) {
    const program = ts.createProgram(inputs, options);
    const diagnostics = ts.getPreEmitDiagnostics(program);
    for (const diagnostic of diagnostics) {
      console.error(diagnostic.file?.fileName, ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    }
    assert.equal(diagnostics.length, 0, `${label} TypeScript diagnostics`);
    if (label === 'reference') assert.equal(program.getSourceFiles().some(file => file.fileName.includes('.starter.')), false);
    console.log(`PASS strict no-emit TypeScript: ${label}`);
  }

  const { JSDOM } = require(resolve('jsdom'));
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
  for (const name of ['window', 'document', 'Node', 'HTMLElement', 'navigator']) {
    Object.defineProperty(globalThis, name, { configurable: true, value: name === 'window' ? dom.window : dom.window[name] });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const React = require(resolve('react'));
  const { render, fireEvent, cleanup, act } = require(resolve('@testing-library/react'));
  const clock = require(resolve('@sinonjs/fake-timers')).install({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  const modules = new Map();
  function load(filename) {
    if (modules.has(filename)) return modules.get(filename).exports;
    const mod = new Module(filename, module);
    modules.set(filename, mod);
    mod.filename = filename;
    mod.require = name => {
      if (name.startsWith('.')) return load(path.resolve(path.dirname(filename), `${name}.tsx`));
      return require(resolve(name));
    };
    const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: options }).outputText;
    mod._compile(source, filename);
    return mod.exports;
  }
  const helpers = load(path.join(__dirname, '01-autocomplete/Autocomplete.helpers.tsx'));
  const Component = load(reference).default;
  const originalSearch = helpers.searchFruits;
  const tick = milliseconds => act(async () => { await clock.tickAsync(milliseconds); });
  const type = (input, value) => fireEvent.change(input, { target: { value } });
  const key = (input, value) => fireEvent.keyDown(input, { key: value });
  let checks = 0;
  async function test(label, callback) {
    try {
      await callback();
      console.log(`PASS ${label}`);
      checks += 1;
    } finally {
      cleanup();
      helpers.searchFruits = originalSearch;
      assert.equal(clock.countTimers(), 0, `${label}: pending timers after cleanup`);
    }
  }
  try {
    await test('fixture pre-abort, deterministic error, and listener cleanup', async () => {
      const aborted = new AbortController();
      aborted.abort();
      await assert.rejects(helpers.searchFruits('ap', aborted.signal), { name: 'AbortError' });
      for (const query of ['apple', 'error', 'abort']) {
        const controller = new AbortController();
        let adds = 0;
        let removes = 0;
        const add = controller.signal.addEventListener.bind(controller.signal);
        const remove = controller.signal.removeEventListener.bind(controller.signal);
        controller.signal.addEventListener = (...args) => { adds += 1; return add(...args); };
        controller.signal.removeEventListener = (...args) => { removes += 1; return remove(...args); };
        const result = helpers.searchFruits(query, controller.signal).then(value => value, error => error);
        if (query === 'abort') controller.abort();
        await tick(200);
        const value = await result;
        if (query === 'apple') assert(value.includes('Apple'));
        else assert(value instanceof Error);
        assert.equal(adds, 1);
        assert.equal(removes, 1);
      }
    });
    await test('minimum input, debounce, and current-query-only options', async () => {
      const view = render(React.createElement(Component));
      const input = view.getByRole('combobox');
      type(input, 'a');
      assert.equal(clock.countTimers(), 0);
      type(input, 'ap');
      await tick(300);
      type(input, 'apple');
      assert.equal(view.queryAllByRole('option').length, 0);
      await tick(500);
      assert.deepEqual(view.getAllByRole('option').map(node => node.textContent), ['Apple', 'Pineapple']);
    });
    await test('abort-ignoring response cannot commit during new debounce', async () => {
      const pending = [];
      helpers.searchFruits = query => new Promise(resolveResult => pending.push({ query, resolveResult }));
      const view = render(React.createElement(Component));
      const input = view.getByRole('combobox');
      type(input, 'ap');
      await tick(300);
      type(input, 'apple');
      await act(async () => pending[0].resolveResult(['Apricot']));
      assert.equal(view.queryAllByRole('option').length, 0);
      key(input, 'Enter');
      assert.equal(view.queryByText(/Selected:/), null);
      await tick(300);
      await act(async () => pending[1].resolveResult(['Apple']));
      assert.equal(view.getByRole('option').textContent, 'Apple');
    });
    await test('retry issues a fresh request and recovers from one failure', async () => {
      let calls = 0;
      helpers.searchFruits = async () => {
        calls += 1;
        if (calls === 1) throw new Error('Test failure');
        return ['Apple'];
      };
      const view = render(React.createElement(Component));
      type(view.getByRole('combobox'), 'apple');
      await tick(300);
      fireEvent.click(view.getByRole('button', { name: 'Retry' }));
      await tick(300);
      assert.equal(calls, 2);
      assert.equal(view.getByRole('option').textContent, 'Apple');
    });
    await test('ArrowUp from -1, Tab/Escape/blur, and rendered active descendant', async () => {
      const view = render(React.createElement(Component));
      const input = view.getByRole('combobox');
      type(input, 'apple');
      await tick(500);
      key(input, 'ArrowUp');
      assert.equal(document.getElementById(input.getAttribute('aria-activedescendant')).textContent, 'Pineapple');
      for (const closeKey of ['Tab', 'Escape']) {
        key(input, closeKey);
        assert.equal(input.hasAttribute('aria-activedescendant'), false);
        assert.equal(view.queryByRole('listbox'), null);
        key(input, 'Enter');
        assert.equal(view.queryByText(/Selected:/), null);
        key(input, 'ArrowDown');
        assert.equal(document.getElementById(input.getAttribute('aria-activedescendant')).textContent, 'Apple');
      }
      fireEvent.blur(input, { relatedTarget: document.body });
      assert.equal(input.hasAttribute('aria-activedescendant'), false);
      assert.equal(view.queryByRole('listbox'), null);
    });
    await test('independent IDs, pointer selection, and outside close', async () => {
      const view = render(React.createElement(React.Fragment, null, React.createElement(Component), React.createElement(Component)));
      const [first, second] = view.getAllByRole('combobox');
      assert.notEqual(first.id, second.id);
      type(first, 'apple');
      await tick(500);
      fireEvent.click(view.getAllByRole('option')[0]);
      assert.equal(first.value, 'Apple');
      assert(view.getByText('Selected: Apple'));
      type(first, 'pear');
      assert.equal(view.queryByText(/Selected:/), null);
      fireEvent.pointerDown(document.body);
      assert.equal(first.getAttribute('aria-expanded'), 'false');
    });
    await test('StrictMode unmount aborts pending work and removes document listener', async () => {
      const signals = [];
      helpers.searchFruits = (query, signal) => { signals.push(signal); return originalSearch(query, signal); };
      const listeners = new Set();
      const add = document.addEventListener;
      const remove = document.removeEventListener;
      document.addEventListener = function (type, listener, ...args) {
        if (type === 'pointerdown') listeners.add(listener);
        return add.call(this, type, listener, ...args);
      };
      document.removeEventListener = function (type, listener, ...args) {
        if (type === 'pointerdown') listeners.delete(listener);
        return remove.call(this, type, listener, ...args);
      };
      try {
        const view = render(React.createElement(React.StrictMode, null, React.createElement(Component)));
        assert.equal(listeners.size, 1);
        type(view.getByRole('combobox'), 'ap');
        await tick(300);
        view.unmount();
        assert(signals.length > 0 && signals.every(signal => signal.aborted));
        assert.equal(clock.countTimers(), 0);
        assert.equal(listeners.size, 0);
      } finally {
        document.addEventListener = add;
        document.removeEventListener = remove;
      }
    });
    await test('feed fixture pagination, explicit failure, recovery, and cancellation', async () => {
      const { fetchPosts } = load(path.join(__dirname, '02-infinite-scroll/Feed.helpers.ts'));
      const lastPage = fetchPosts(120);
      await tick(500);
      assert.equal((await lastPage).items.length, 17);
      assert.equal((await lastPage).nextCursor, null);
      const failure = assert.rejects(fetchPosts(20, { fail: true }), /Simulated feed error/);
      await tick(500);
      await failure;
      const retry = fetchPosts(20);
      await tick(500);
      assert.equal((await retry).items[0].id, 'post-20');
      const controller = new AbortController();
      const canceled = assert.rejects(fetchPosts(0, { signal: controller.signal }), { name: 'AbortError' });
      controller.abort();
      await canceled;
      await assert.rejects(fetchPosts(0, { signal: controller.signal }), { name: 'AbortError' });
      await assert.rejects(fetchPosts(-1), RangeError);
    });
    console.log(`Verified ${checks} runtime groups with React ${React.version}, TypeScript ${ts.version}.`);
  } finally {
    cleanup();
    clock.uninstall();
    dom.window.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });