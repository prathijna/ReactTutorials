# More coding questions from real interview experiences

Back to the [index](README.md). First coding page: [04-coding-questions.md](04-coding-questions.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- `js` blocks run as they are with `node` or in the browser console.
- Blocks that start with `// File:` are complete React + TypeScript files with a default
  `App` export. Paste one into `src/App.tsx` of a `react-ts` sandbox and it runs.
- Several write-ups said the same thing: understanding a concept and writing it from
  memory under pressure are different skills. Type these out yourself, with a timer.

| # | Question | Repeats |
|---|---|---|
| C10 | Flatten a nested array without `flat()` | |
| C11 | Polyfills for `map()`, `filter()` and `find()` | |
| C12 | Second most frequent number, returning all ties | |
| C13 | Reusable searchable dropdown | +1 |
| C14 | Save clicked many times: only the final request counts | |
| C15 | Progress bars that run one after another, with cancel | +1 |
| C16 | File explorer: move a folder with its children | +1 |
| C17 | Reusable typed API hook used in two components | +2 |
| C18 | Debugging task: find the bugs in a component | +1 |
| C19 | Data table with 10,000 rows, sorting and filtering | |

At the end: how to practise machine coding in two days.

---

### C10. Flatten a nested array without using `flat()`

Given `[1, [2, 3], [4, [5, 6]]]`, return `[1, 2, 3, 4, 5, 6]`.

**Say this:** "I walk through the array. If an item is an array I flatten it by calling
the same function again, otherwise I add it to the result. That is recursion, and it is
O(n) in the total number of elements. If the nesting could be extremely deep, I use an
explicit stack instead, so I cannot overflow the call stack."

```js
// 1. Recursion: the answer to give first
function flatten(arr) {
  const result = [];
  for (const item of arr) {
    if (Array.isArray(item)) result.push(...flatten(item));   // flatten the inner array, then add its items
    else result.push(item);
  }
  return result;
}
flatten([1, [2, 3], [4, [5, 6]]]);            // [1, 2, 3, 4, 5, 6]
flatten([]);                                  // []
flatten([1, [], [[2]], 'a', null]);           // [1, 2, 'a', null]

// 2. The same idea with reduce
const flattenReduce = arr =>
  arr.reduce((acc, item) => acc.concat(Array.isArray(item) ? flattenReduce(item) : item), []);
flattenReduce([1, [2, [3, [4]]]]);            // [1, 2, 3, 4]

// 3. Without recursion: an explicit stack, safe for very deep nesting
function flattenIterative(arr) {
  const stack = [...arr];
  const result = [];
  while (stack.length) {
    const item = stack.pop();                 // take from the end
    if (Array.isArray(item)) stack.push(...item);
    else result.push(item);
  }
  return result.reverse();                    // items came out back to front
}
flattenIterative([1, [2, 3], [4, [5, 6]]]);   // [1, 2, 3, 4, 5, 6]

// 4. Follow-up: flatten only `depth` levels, like flat(depth)
function flattenDepth(arr, depth = 1) {
  if (depth < 1) return arr.slice();
  return arr.reduce((acc, item) => acc.concat(Array.isArray(item) ? flattenDepth(item, depth - 1) : item), []);
}
flattenDepth([1, [2, [3, [4]]]], 1);          // [1, 2, [3, [4]]]
flattenDepth([1, [2, [3, [4]]]], 2);          // [1, 2, 3, [4]]

// 5. Follow-up: flatten a nested object into dotted keys
function flattenObject(obj, prefix = '') {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    const isPlainObject = value !== null && typeof value === 'object' && !Array.isArray(value);
    if (isPlainObject) Object.assign(acc, flattenObject(value, path));
    else acc[path] = value;
    return acc;
  }, {});
}
flattenObject({ a: 1, b: { c: 2, d: { e: 3 } } });   // { a: 1, 'b.c': 2, 'b.d.e': 3 }
```

**Edge cases and follow-ups**

- **Why `Array.isArray` and not `typeof`?** `typeof []` is `'object'`, the same as for a
  plain object or `null`.
- **Strings.** A string is iterable but not an array, so it stays whole, which is what
  you want.
- **Very large inner arrays.** `push(...items)` passes each item as an argument, and
  engines limit the number of arguments. For huge arrays, push in a loop.
- **Deep nesting.** Recursion uses one stack frame per level. Version 3 has no such limit.
- **Does it change the input?** No. All versions build a new array.
- **Complexity.** O(n) time for the recursive and stack versions. The `reduce` and
  `concat` version copies the accumulator repeatedly, so it is slower on big inputs.
- **Using a generator.** `function* walk(arr) { for (const x of arr) Array.isArray(x) ?
  yield* walk(x) : yield x; }` and then `[...walk(arr)]`.

---

### C11. Implement polyfills for `map()`, `filter()` and `find()`

**Say this:** "A polyfill adds a method that the environment is missing, with the same
behaviour as the standard one. For array methods that means: the callback receives the
item, the index and the whole array, an optional second argument sets `this` inside the
callback, the original array is not changed, and `map` and `filter` skip holes in sparse
arrays."

```js
Array.prototype.myMap = function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const result = new Array(this.length);                   // same length as the original
  for (let i = 0; i < this.length; i++) {
    if (i in this) result[i] = callback.call(thisArg, this[i], i, this);   // `i in this` skips holes
  }
  return result;
};

Array.prototype.myFilter = function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  const result = [];
  for (let i = 0; i < this.length; i++) {
    if (i in this && callback.call(thisArg, this[i], i, this)) result.push(this[i]);
  }
  return result;
};

Array.prototype.myFind = function (callback, thisArg) {
  if (typeof callback !== 'function') throw new TypeError(`${callback} is not a function`);
  for (let i = 0; i < this.length; i++) {
    if (callback.call(thisArg, this[i], i, this)) return this[i];   // stop at the first match
  }
  return undefined;
};

Array.prototype.myReduce = function (callback, initialValue) {
  let index = 0;
  let accumulator = initialValue;
  if (arguments.length < 2) {                               // no start value: use the first item
    if (this.length === 0) throw new TypeError('Reduce of empty array with no initial value');
    accumulator = this[0];
    index = 1;
  }
  for (; index < this.length; index++) {
    if (index in this) accumulator = callback(accumulator, this[index], index, this);
  }
  return accumulator;
};

[1, 2, 3].myMap(n => n * 2);                                // [2, 4, 6]
[1, 2, 3].myMap((n, index, arr) => n + index + arr.length); // [4, 6, 8]
[1, 2, 3, 4].myFilter(n => n % 2 === 0);                    // [2, 4]
[5, 12, 8].myFind(n => n > 6);                              // 12
[5, 12, 8].myFind(n => n > 100);                            // undefined
[1, 2, 3].myReduce((sum, n) => sum + n, 0);                 // 6
[1, 2, 3].myReduce((sum, n) => sum + n);                    // 6
[1, 2].myMap(function (n) { return n * this.factor; }, { factor: 10 });   // [10, 20]
[1, , 3].myMap(n => n * 2);                                 // [2, <1 empty item>, 6]
[].myReduce((sum, n) => sum + n);                           // TypeError: Reduce of empty array with no initial value
```

**Edge cases and follow-ups**

- **Why a regular function and not an arrow?** `this` must be the array the method was
  called on. An arrow function would not get it.
- **Why `callback.call(thisArg, ...)`?** The real methods accept a second argument that
  becomes `this` inside the callback.
- **Holes.** `map`, `filter`, `forEach` and `reduce` skip them. `find` does not: it visits
  every index and passes `undefined`.
- **A real polyfill is conditional:** `if (!Array.prototype.map) { ... }`, so it never
  replaces a native implementation.
- **Should you add to built-in prototypes in app code?** No. It affects every array in
  the page and can clash with future standards. In an interview, say so.
- **What else gets asked?** `forEach`, `bind`, `call`, `Promise.all`, `debounce`. See
  [the polyfill drills](../drills/polyfills.js).

---

### C12. Find the second most frequent number. If several are tied, return all of them

**Clarify first**

- What should be returned when there is no second place: an empty array?
- If several numbers tie for first place, is the next frequency down "second"? (Assumed
  yes: second means the second highest count.)

**Approach**

1. Count how often each number appears, with a `Map`.
2. Find the second highest count.
3. Return every number that has that count.

```js
function secondMostFrequent(numbers) {
  const counts = new Map();
  for (const n of numbers) counts.set(n, (counts.get(n) ?? 0) + 1);

  let highest = 0;
  let second = 0;
  for (const count of counts.values()) {
    if (count > highest) {
      second = highest;                       // the old highest becomes second
      highest = count;
    } else if (count < highest && count > second) {
      second = count;
    }
  }

  if (second === 0) return [];                // every number has the same count, or the input is empty
  return [...counts].filter(([, count]) => count === second).map(([n]) => n);
}

secondMostFrequent([1, 1, 1, 2, 2, 3, 3, 4]);   // [2, 3]   (1 appears three times; 2 and 3 tie with two)
secondMostFrequent([5, 5, 5, 7, 7, 9]);         // [7]
secondMostFrequent([9, 7, 7, 5, 5, 5]);         // [7]      (order of the input does not matter)
secondMostFrequent([4, 4, 6, 6]);               // []       (all tied for first, so there is no second)
secondMostFrequent([8]);                        // []
secondMostFrequent([]);                         // []
```

**Edge cases and follow-ups**

- **Complexity.** One pass to count and one pass over the distinct values: O(n) time and
  O(k) space for k distinct numbers. Sorting the counts would be O(k log k) and is not
  needed.
- **Why `Map` and not an object?** Object keys are strings, so the numbers would come
  back as `'1'` and `'2'`. A `Map` keeps the original type and insertion order.
- **Why `count < highest` in the second branch?** Without it, a number tied with the
  highest would be recorded as "second".
- **Generalise to the k-th most frequent.** Collect the distinct counts, sort them in
  descending order and take index `k - 1`.
- **Same question for characters in a string.** Identical code: iterate over the string.

---

### [+1] C13. Build a reusable searchable dropdown

Reported as a 90-minute machine-coding round. It has to support searching, selecting and
different datasets, and the follow-up discussion was about large lists.

**Clarify first**

- Single or multiple selection? Is the data local, or fetched as the user types?
- How many options at most? Should it be controlled by the parent?
- What identifies an option? Labels can repeat, so not the label.

**Approach**

1. Make the component generic over the option type `T`. The parent supplies `getKey` and
   `getLabel`, so it works with any dataset.
2. Controlled: the parent owns `value` and gets `onChange`.
3. Internal state is only UI state: open or closed, the search text, the highlighted row.
4. Filter with `useMemo`. Render at most `maxVisible` matches.
5. Keyboard: Down and Up move the highlight and wrap, Enter selects, Escape closes.
6. Combobox ARIA roles, so screen readers follow what is happening.

```tsx
// File: SearchableDropdown.tsx
import { useEffect, useId, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';

type SearchableDropdownProps<T> = {
  label: string;
  options: T[];
  value: T | null;
  onChange: (option: T) => void;
  getKey: (option: T) => string | number;       // identity. Never the label: two options can share one.
  getLabel: (option: T) => string;
  maxVisible?: number;                           // most matches to render at once
};

export function SearchableDropdown<T>({
  label,
  options,
  value,
  onChange,
  getKey,
  getLabel,
  maxVisible = 50,
}: SearchableDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const id = useId();                                            // unique ids, so two dropdowns can share a page

  const matches = useMemo(() => {
    const text = query.trim().toLowerCase();
    return text ? options.filter(option => getLabel(option).toLowerCase().includes(text)) : options;
  }, [options, query, getLabel]);
  const visible = matches.slice(0, maxVisible);
  const active = Math.min(activeIndex, visible.length - 1);      // stays valid if the options shrink. -1 when empty.
  const activeId = isOpen && active >= 0 ? `${id}-option-${active}` : undefined;

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });   // keep the highlight in view
  }, [activeId]);

  const open = () => {
    setIsOpen(true);
    setActiveIndex(0);
  };
  const close = () => {
    setIsOpen(false);
    setQuery('');
  };
  const select = (option: T) => {
    onChange(option);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();                                    // keep the text cursor where it is
      if (!isOpen) {
        open();
        return;
      }
      if (visible.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((active + step + visible.length) % visible.length);   // wrap around at both ends
    } else if (event.key === 'Enter' && isOpen && active >= 0) {
      event.preventDefault();                                    // do not submit a surrounding form
      select(visible[active]);
    } else if (event.key === 'Escape') {
      close();
    }
  };

  return (
    <div style={{ position: 'relative', width: 280, marginBottom: 8 }}>
      <label htmlFor={`${id}-input`}>{label}</label>{' '}
      <input
        id={`${id}-input`}
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        autoComplete="off"
        placeholder="Search…"
        value={isOpen ? query : value ? getLabel(value) : ''}   // closed: the selection. Open: what is being typed.
        onChange={event => {
          setQuery(event.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
        onClick={open}
        onBlur={close}
        onKeyDown={handleKeyDown}
      />
      {isOpen && (
        <div style={{ position: 'absolute', zIndex: 1, left: 0, right: 0, background: 'white', border: '1px solid #999' }}>
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: 200, overflowY: 'auto' }}
          >
            {visible.map((option, index) => (
              <li
                key={getKey(option)}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={event => event.preventDefault()}   // keep focus in the input, so blur does not close the list first
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => select(option)}
                style={{
                  padding: '4px 8px',
                  background: index === active ? '#dbeafe' : undefined,
                  fontWeight: value !== null && getKey(value) === getKey(option) ? 700 : 400,
                }}
              >
                {getLabel(option)}
              </li>
            ))}
          </ul>
          <p role="status" style={{ margin: 0, padding: '4px 8px', fontSize: 12 }}>
            {visible.length === 0
              ? 'No matches'
              : matches.length > visible.length
                ? `Showing ${visible.length} of ${matches.length}. Type to narrow down.`
                : `${matches.length} options`}
          </p>
        </div>
      )}
    </div>
  );
}

type Player = { id: number; name: string; city: string };

const PLAYERS: Player[] = [
  { id: 1, name: 'Anu', city: 'Pune' },
  { id: 2, name: 'Anu', city: 'Delhi' },                         // same label, different person
  { id: 3, name: 'Ravi', city: 'Goa' },
  { id: 4, name: 'Annu', city: 'Pune' },
];
const TABLES = Array.from({ length: 5000 }, (_, index) => `Table ${index + 1}`);

// Defined once outside the component, so their identity is stable between renders
const playerKey = (player: Player) => player.id;
const playerLabel = (player: Player) => player.name;
const sameText = (text: string) => text;

export default function App() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [table, setTable] = useState<string | null>(null);
  return (
    <main>
      <SearchableDropdown label="Player" options={PLAYERS} value={player} onChange={setPlayer} getKey={playerKey} getLabel={playerLabel} />
      <p>{player ? `Selected player id ${player.id} from ${player.city}` : 'No player selected'}</p>
      <SearchableDropdown label="Table" options={TABLES} value={table} onChange={setTable} getKey={sameText} getLabel={sameText} />
      <p>{table ? `Selected ${table}` : 'No table selected'}</p>
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Two options with the same label.** Selection and React keys use `getKey`, so choosing
  the second "Anu" selects id 2. For the user, show a second line (city) so they can tell
  them apart.
- **Keyboard only.** Down opens the list. Down and Up move and wrap. Enter selects.
  Escape closes without changing the value. Tab moves on and the blur closes the list.
- **The options change while it is open.** The highlighted index is clamped during
  render, so it can never point past the end. If the selected value is no longer in the
  list, the parent decides what to do, because the parent owns the value.
- **Thousands of options.** Three levels, in order: cap what is rendered (done here, with
  a message), debounce the filtering or use `useDeferredValue`, then virtualise the list.
  For remote data, search on the server and handle out-of-order responses
  ([C2](04-coding-questions.md)).
- **Why `onMouseDown` with `preventDefault`?** Clicking an option would blur the input,
  and the blur handler closes the list before the click arrives.
- **Unstable `getLabel`.** If the parent passes an inline arrow, the `useMemo` recomputes
  on every render. It still works, only without the caching.
- **Multi-select.** `value` becomes `T[]`, selecting toggles membership, the list stays
  open, and the selected items are shown as removable chips.
- **Accessibility.** The input has `role="combobox"` with `aria-expanded`,
  `aria-controls` and `aria-activedescendant`. The count is announced through
  `role="status"`. See [P8](05-project-typescript-accessibility.md).

---

### C14. A user clicks Save several times. Make sure only the final request counts

Asked as: "A user clicks the Save button multiple times, causing multiple API calls. How
would you ensure that only the final request is processed? Implement it in React."

**Clarify first**

- Should the extra clicks be prevented, or can the data change between clicks so that the
  last click must win?
- Does the server need to be protected too? (See [W11](09-web-apis-and-production.md).)

**Three strategies**

| Strategy | What happens | Use when |
|---|---|---|
| Disable the button while saving | The extra clicks never happen | The data cannot change between clicks |
| Debounce the click | One request, after the clicks stop | Rapid repeated clicks or autosave |
| Cancel the previous request, latest wins | Each click replaces the request in flight | The last click must be the one that counts |

The question asks for the third. Each click aborts the request that is still running and
starts a new one. A response from a replaced request is ignored.

```tsx
// File: SaveLatest.tsx
import { useEffect, useRef, useState } from 'react';

type SaveFn = (text: string, signal: AbortSignal) => Promise<string>;

// Fake API: takes one second and can be cancelled
let requestNumber = 0;
const fakeSave: SaveFn = (text, signal) =>
  new Promise((resolve, reject) => {
    const thisRequest = ++requestNumber;
    const timer = setTimeout(() => resolve(`Saved "${text}" (request ${thisRequest})`), 1000);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Cancelled', 'AbortError'));
      },
      { once: true },
    );
  });

type Status =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: string }
  | { kind: 'error'; message: string };

export function NoteEditor({ save = fakeSave }: { save?: SaveFn }) {
  const [text, setText] = useState('First draft');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [clicks, setClicks] = useState(0);
  const controllerRef = useRef<AbortController | null>(null);   // the request currently in flight

  const handleSave = async () => {
    controllerRef.current?.abort();                    // 1. cancel the request that is still running
    const controller = new AbortController();
    controllerRef.current = controller;                // 2. this one is now the latest
    setClicks(count => count + 1);
    setStatus({ kind: 'saving' });
    try {
      const message = await save(text, controller.signal);
      if (controller.signal.aborted) return;           // 3. a newer click replaced this one: ignore its result
      setStatus({ kind: 'saved', message });
    } catch (error) {
      if (controller.signal.aborted) return;           // a cancelled request is not an error
      setStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Save failed' });
    }
  };

  useEffect(() => () => controllerRef.current?.abort(), []);   // cancel on unmount

  return (
    <section>
      <label htmlFor="note">Note</label>{' '}
      <input id="note" value={text} onChange={event => setText(event.target.value)} />{' '}
      <button type="button" onClick={() => void handleSave()}>
        Save
      </button>
      <p>Save clicked {clicks} times</p>
      <p role="status">
        {status.kind === 'idle' && 'Not saved yet'}
        {status.kind === 'saving' && 'Saving…'}
        {status.kind === 'saved' && status.message}
      </p>
      {status.kind === 'error' && <p role="alert">{status.message}</p>}
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Click Save quickly, several times</h1>
      <NoteEditor />
    </main>
  );
}
```

Click Save five times quickly: the message says `request 5`. Requests 1 to 4 were
cancelled and never reported.

The other two strategies, for comparison:

```tsx
// Prevent the extra clicks: simplest, and right for most forms
const saveButton = (
  <button type="submit" disabled={status.kind === 'saving'}>
    {status.kind === 'saving' ? 'Saving…' : 'Save'}
  </button>
);

// Debounce: one request, 500ms after the last click. `debounce` is the helper from C5.
const debouncedSave = useMemo(() => debounce((value: string) => void saveNote(value), 500), []);
useEffect(() => debouncedSave.cancel, [debouncedSave]);
```

**Edge cases and follow-ups**

- **Did the server process the cancelled requests?** Possibly. Aborting only stops the
  browser waiting. If the first request already reached the server, it may be saved, and
  it may even finish after the last one. A real guarantee needs the server: an idempotency
  key, or a version number so an older write cannot overwrite a newer one.
- **Why check `signal.aborted` after `await`?** A response can arrive in the same moment
  as the abort, or the API layer may ignore the signal. The check makes the result safe
  either way.
- **Why a ref for the controller?** It must survive re-renders, and changing it should
  not cause a render.
- **Which data does each click send?** The text at the moment of that click. The last
  click therefore carries the newest text.
- **Autosave while typing.** Debounce the save and also cancel the request in flight, so
  both the number of calls and the order are under control.
- **With TanStack Query.** A mutation does not cancel earlier ones by itself. Disable the
  button with `isPending`, or pass an `AbortSignal` yourself.

---

### [+1] C15. Progress bars that run one after another, with cancellation

Asked as: "You've implemented multiple progress bars. Now make them execute sequentially,
with cancellation support", and listed under "queued progress bars" in the timer patterns.

**Clarify first**

- Does a new bar start immediately or wait for the earlier ones? (Wait: it is a queue.)
- What does cancel mean for a running bar, and for one that is still waiting?

**Approach**

1. State is a list of bars: `id`, `progress` and `cancelled`.
2. Do not store "which bar is running". Derive it: the first bar that is not finished and
   not cancelled.
3. One effect, keyed on that id, runs one interval that advances that bar.
4. When the bar finishes or is cancelled, the derived id changes. React runs the cleanup,
   which clears the interval, and starts the effect again for the next bar.

```tsx
// File: ProgressQueue.tsx
import { useEffect, useRef, useState } from 'react';

type Bar = { id: number; progress: number; cancelled: boolean };

export function ProgressQueue({ tickMs = 200 }: { tickMs?: number }) {
  const [bars, setBars] = useState<Bar[]>([]);
  const nextId = useRef(1);

  // Derived, not stored: the first bar that still has work to do is the one that runs
  const activeId = bars.find(bar => !bar.cancelled && bar.progress < 100)?.id;

  useEffect(() => {
    if (activeId === undefined) return;                // nothing waiting
    const timer = setInterval(() => {
      setBars(current =>
        current.map(bar => (bar.id === activeId ? { ...bar, progress: Math.min(100, bar.progress + 10) } : bar)),
      );
    }, tickMs);
    return () => clearInterval(timer);                 // runs when this bar finishes, is cancelled, or on unmount
  }, [activeId, tickMs]);

  const addBar = () => {
    const id = nextId.current++;                       // read the id outside the updater, so the updater stays pure
    setBars(current => [...current, { id, progress: 0, cancelled: false }]);
  };

  const cancel = (id: number) =>
    setBars(current => current.map(bar => (bar.id === id ? { ...bar, cancelled: true } : bar)));

  return (
    <section>
      <button type="button" onClick={addBar}>
        Add task
      </button>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {bars.map(bar => {
          const status = bar.cancelled ? 'cancelled' : bar.progress >= 100 ? 'done' : bar.id === activeId ? 'running' : 'queued';
          return (
            <li key={bar.id}>
              <progress max={100} value={bar.progress} aria-label={`Task ${bar.id}`} />{' '}
              <span>
                Task {bar.id}: {status} ({bar.progress}%)
              </span>{' '}
              {(status === 'running' || status === 'queued') && (
                <button type="button" onClick={() => cancel(bar.id)}>
                  Cancel task {bar.id}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Queued progress bars</h1>
      <p>Add several tasks quickly. They run one at a time.</p>
      <ProgressQueue />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why derive the active bar instead of storing it?** A stored "current index" has to be
  updated in several places (finish, cancel, add) and can point at the wrong bar. Derived
  from the list, it is always right.
- **Cancel the running bar.** It is marked cancelled, the derived id moves to the next
  bar, the old interval is cleared, and the next bar starts.
- **Cancel a queued bar.** It is skipped when its turn would have come.
- **Why the updater form of `setBars`?** The interval callback was created in an earlier
  render. `current => ...` always receives the latest list, so there is no stale value.
- **Unmount while running.** The cleanup clears the interval, so nothing updates state
  afterwards.
- **Change the requirement: run three at a time.** Derive a list of ids instead:
  `bars.filter(isUnfinished).slice(0, 3)`, and advance every bar whose id is in it.
- **Change the requirement: pause and resume.** Add a `paused` flag and exclude paused
  bars when deriving the active one.
- **Real work instead of a timer.** Each bar would own an upload or request. Cancel then
  calls `AbortController.abort()`, and progress comes from upload progress events.
- **Accessibility.** The native `<progress>` element is announced as a progress bar, and
  each one has a label.

---

### [+1] C16. File explorer: move a folder, with everything inside it, into another folder

Asked as: "You've implemented nested folders. Now support moving an entire folder,
including its children, into another folder", and listed under recursion and nested data.

**Clarify first**

- Can a folder be moved into itself or into one of its own subfolders? (It must not: the
  folder would disappear.)
- Drag and drop, or is a button enough for the interview? (Buttons first. They are also
  keyboard accessible.)

**Approach**

1. The tree is nested data: a node is a folder when it has a `children` array.
2. Write small pure functions that return a new tree: `findNode`, `removeNode`,
   `insertNode`.
3. `moveNode` is remove plus insert, after three checks: both nodes exist, the target is
   a folder, and the target is not inside the node being moved.
4. Render with a recursive component.

```tsx
// File: FileExplorer.tsx
import { useState } from 'react';

export type TreeNode = { id: string; name: string; children?: TreeNode[] };   // children present means folder

export function findNode(nodes: TreeNode[], id: string): TreeNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = node.children ? findNode(node.children, id) : undefined;
    if (found) return found;
  }
  return undefined;
}

// Both helpers return new arrays and objects. The old tree is never changed.
function removeNode(nodes: TreeNode[], id: string): TreeNode[] {
  return nodes
    .filter(node => node.id !== id)
    .map(node => (node.children ? { ...node, children: removeNode(node.children, id) } : node));
}

function insertNode(nodes: TreeNode[], folderId: string, child: TreeNode): TreeNode[] {
  return nodes.map(node => {
    if (!node.children) return node;
    if (node.id === folderId) return { ...node, children: [...node.children, child] };
    return { ...node, children: insertNode(node.children, folderId, child) };
  });
}

export function moveNode(tree: TreeNode[], nodeId: string, targetFolderId: string): TreeNode[] {
  const node = findNode(tree, nodeId);
  const target = findNode(tree, targetFolderId);
  if (!node || !target?.children) return tree;                         // unknown id, or the target is a file
  if (findNode([node], targetFolderId)) return tree;                   // into itself or into its own subtree
  if (target.children.some(child => child.id === nodeId)) return tree; // already there
  return insertNode(removeNode(tree, nodeId), targetFolderId, node);   // the node moves with all its children
}

const INITIAL_TREE: TreeNode[] = [
  {
    id: 'root',
    name: 'Club',
    children: [
      { id: 'docs', name: 'Documents', children: [{ id: 'rules', name: 'rules.pdf' }] },
      {
        id: 'photos',
        name: 'Photos',
        children: [
          { id: 'y2026', name: '2026', children: [{ id: 'final', name: 'final-table.jpg' }] },
          { id: 'logo', name: 'logo.png' },
        ],
      },
      { id: 'notes', name: 'notes.txt' },
    ],
  },
];

type TreeItemProps = {
  node: TreeNode;
  depth: number;
  moving: TreeNode | undefined;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onStartMove: (id: string) => void;
  onMoveHere: (folderId: string) => void;
};

// A component that renders itself for each child: recursion in the UI
function TreeItem({ node, depth, moving, collapsed, onToggle, onStartMove, onMoveHere }: TreeItemProps) {
  const isFolder = node.children !== undefined;
  const isOpen = !collapsed.has(node.id);
  const canReceive =
    moving !== undefined &&
    isFolder &&
    !findNode([moving], node.id) &&                                    // not the moving folder or anything inside it
    !node.children?.some(child => child.id === moving.id);             // not the folder it is already in

  return (
    <li>
      {isFolder ? (
        <button type="button" aria-expanded={isOpen} onClick={() => onToggle(node.id)}>
          {isOpen ? '-' : '+'} {node.name}
        </button>
      ) : (
        <span>{node.name}</span>
      )}{' '}
      {!moving && depth > 0 && (
        <button type="button" onClick={() => onStartMove(node.id)}>
          Move {node.name}
        </button>
      )}
      {canReceive && (
        <button type="button" onClick={() => onMoveHere(node.id)}>
          Move into {node.name}
        </button>
      )}
      {isFolder && isOpen && (
        <ul>
          {node.children?.map(child => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              moving={moving}
              collapsed={collapsed}
              onToggle={onToggle}
              onStartMove={onStartMove}
              onMoveHere={onMoveHere}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function FileExplorer({ initialTree = INITIAL_TREE }: { initialTree?: TreeNode[] }) {
  const [tree, setTree] = useState(initialTree);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [movingId, setMovingId] = useState<string | null>(null);
  const moving = movingId ? findNode(tree, movingId) : undefined;

  const toggle = (id: string) =>
    setCollapsed(current => {
      const next = new Set(current);                                   // copy, then change the copy
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const moveHere = (folderId: string) => {
    if (movingId) setTree(current => moveNode(current, movingId, folderId));
    setMovingId(null);
  };

  return (
    <section>
      {moving && (
        <p role="status">
          Moving {moving.name}. Choose a folder.{' '}
          <button type="button" onClick={() => setMovingId(null)}>
            Cancel move
          </button>
        </p>
      )}
      <ul>
        {tree.map(node => (
          <TreeItem
            key={node.id}
            node={node}
            depth={0}
            moving={moving}
            collapsed={collapsed}
            onToggle={toggle}
            onStartMove={setMovingId}
            onMoveHere={moveHere}
          />
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>File explorer</h1>
      <FileExplorer />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Moving a folder into its own subfolder.** Removing it would also remove the target,
  and the whole branch would vanish. `findNode([node], targetFolderId)` detects this, and
  the UI does not offer those folders as targets.
- **Why does the folder keep its children?** The node object is inserted as it is, with
  its `children` array. Nothing inside it needs to be touched.
- **Why immutable updates?** React compares references to decide what changed. Mutating
  the old tree would also break undo and memoised children.
- **Is expanded state lost on a move?** No. It is stored by id in a separate `Set`, not
  inside the tree nodes, so it follows the node wherever it goes.
- **A name clash in the target folder.** Decide a rule: reject, rename (`Photos (2)`) or
  ask the user.
- **Performance on a large tree.** `removeNode` copies every folder, even untouched
  ones. Return the original node when its children did not change, so unchanged branches
  keep their reference and memoised rows can skip rendering. For very large trees, store
  nodes in a flat map by id with a `parentId`, which makes a move a constant-time update.
- **Other operations.** Add is `insertNode`. Delete is `removeNode`. Rename maps over the
  tree and replaces one node.
- **Drag and drop.** Same `moveNode`, triggered from `onDrop`, with the dragged id kept
  in `dataTransfer`. Keep the buttons for keyboard users.
- **Accessibility.** A full tree view uses `role="tree"` and `role="treeitem"` with
  arrow-key navigation. Buttons with `aria-expanded` are a reasonable first step.

The timed exercise version is in
[machine-coding/03-file-tree](../machine-coding/03-file-tree/README.md).

---

### [+2] C17. Build a reusable, typed API hook and use it in two components

Asked as: "Build a reusable API custom hook with loading and error handling, then use it
in two components", "Implement API integration with loading functionality using a custom
hook and reuse that hook in two different components", and in an app-coding round: "a
typed hook driving a data fetch with proper states; discriminated-union state, one status
field, not three booleans; cleanup and the stale-response guard; generics on hooks,
narrowing in render branches".

**Approach**

1. The hook is generic: `useApi<T>` returns state typed with `T`.
2. State is one union with a `status` field. `data` exists only when the status is
   `success`, so the compiler stops you reading it too early.
3. The effect aborts on cleanup and ignores a response that arrives after that.
4. The hook takes a `key` and a `request` function. The key decides when to fetch again.
   The function is kept in a ref, so passing a new inline function on every render does
   not restart the request.
5. A small generic `ApiView` component holds the loading and error branches once.

```tsx
// File: useApi.tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'success'; data: T };

// `key` decides when to fetch again. `request` does the work and can be any async function.
export function useApi<T>(key: string, request: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<ApiState<T>>({ status: 'loading' });
  const [reloadCount, setReloadCount] = useState(0);

  const requestRef = useRef(request);
  useEffect(() => {
    requestRef.current = request;                      // keep the newest function without re-running the fetch
  });

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    requestRef
      .current(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ status: 'success', data });   // stale-response guard
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', error: error instanceof Error ? error.message : 'Unknown error' });
      });
    return () => controller.abort();                   // key changed or component unmounted
  }, [key, reloadCount]);

  const reload = useCallback(() => setReloadCount(count => count + 1), []);
  return { state, reload };
}

type ApiViewProps<T> = { state: ApiState<T>; onRetry: () => void; children: (data: T) => ReactNode };

// The loading and error branches, written once and shared by every screen
export function ApiView<T>({ state, onRetry, children }: ApiViewProps<T>) {
  if (state.status === 'loading') return <p role="status">Loading…</p>;
  if (state.status === 'error') {
    return (
      <p role="alert">
        {state.error}{' '}
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      </p>
    );
  }
  return <>{children(state.data)}</>;                  // narrowed: data exists only in the success branch
}

type Player = { id: number; name: string };
type TableSummary = { open: number; full: number };

function respondAfter<T>(value: T, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(value), ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Cancelled', 'AbortError'));
      },
      { once: true },
    );
  });
}

// Fake API layer. With a real backend each function calls fetch, checks response.ok and returns typed JSON.
export const api = {
  getPlayers: (signal: AbortSignal) =>
    respondAfter<Player[]>([{ id: 1, name: 'Anu' }, { id: 2, name: 'Ravi' }], 500, signal),
  getTables: (signal: AbortSignal) => respondAfter<TableSummary>({ open: 3, full: 5 }, 900, signal),
};

export function PlayerList() {
  const { state, reload } = useApi('players', api.getPlayers);       // T is inferred as Player[]
  return (
    <section>
      <h2>Players</h2>
      <ApiView state={state} onRetry={reload}>
        {players => (
          <ul>
            {players.map(player => (
              <li key={player.id}>{player.name}</li>
            ))}
          </ul>
        )}
      </ApiView>
    </section>
  );
}

export function TableStatus() {
  const { state, reload } = useApi('tables', api.getTables);         // T is inferred as TableSummary
  return (
    <section>
      <h2>Tables</h2>
      <ApiView state={state} onRetry={reload}>
        {tables => (
          <p>
            {tables.open} open, {tables.full} full
          </p>
        )}
      </ApiView>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <PlayerList />
      <TableStatus />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why one `status` field instead of `isLoading`, `error` and `data`?** Three separate
  values allow impossible combinations, such as loading with an old error. With a union,
  `state.data` does not compile unless you have checked `status === 'success'`.
- **Why keep `request` in a ref?** If the effect depended on the function, an inline
  arrow would be new on every render and the request would restart forever. The ref gives
  the effect the newest function without making it a dependency.
- **What is the stale-response guard?** The check on `signal.aborted` before `setState`.
  A response for an old key, or one that arrives after unmount, is dropped.
- **Do the two components share data?** No. Each call to the hook has its own state and
  its own request. Sharing needs a cache keyed by `key`, which is what TanStack Query
  provides.
- **How does TypeScript know `players` is `Player[]`?** `T` is inferred from the return
  type of `api.getPlayers`, flows into `ApiState<T>`, and from there into the `children`
  function of `ApiView`.
- **What would you add next?** A cache, retries with backoff for network errors, a
  `skip` option, and refetch on window focus.
- **Why a custom hook at all?** It removes the duplicated loading, error and cleanup
  logic from every component. Custom hooks share logic, not state. See
  [R20](08-react-more.md).

---

### [+1] C18. Debugging task: find the problems in this component

Asked as: "Debug a given code snippet and identify potential issues", "A React debugging
task: fix the broken flow inside a working app".

Read the code and list every problem before looking at the answers. There are at least
nine.

```tsx
// Buggy version
function UserSearch() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [seconds, setSeconds] = useState(0);

  useEffect(async () => {
    const response = await fetch('/api/users?q=' + query);
    const data = await response.json();
    setUsers(data);
  });

  useEffect(() => {
    setInterval(() => setSeconds(seconds + 1), 1000);
  }, []);

  const sorted = users.sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <p>Open for {seconds}s</p>
      {sorted.map((user, index) => (
        <li key={index} onClick={selectUser(user)}>
          {user.name}
        </li>
      ))}
    </div>
  );
}
```

| # | Problem | What goes wrong | Fix |
|---|---|---|---|
| 1 | The effect callback is `async` | It returns a promise, and React expects nothing or a cleanup function | Define an async function inside and call it |
| 2 | No dependency array | The effect runs after every render, sets state, renders again: an endless stream of requests | `[query]` |
| 3 | No status check, no error handling, text not encoded | A 500 is treated as data, a failure is silent, and `&` in the text breaks the URL | Check `response.ok`, `try`/`catch`, `encodeURIComponent` |
| 4 | No cancellation | An older response can arrive last and replace newer results | `AbortController`, and ignore outdated responses |
| 5 | The interval is never cleared | It keeps running after unmount: a memory leak | Return `() => clearInterval(timer)` |
| 6 | `seconds + 1` inside an effect with `[]` | `seconds` is always 0 in that closure, so the screen stays at 1 | `setSeconds(value => value + 1)` |
| 7 | `users.sort(...)` | `sort` changes the state array in place | Sort a copy: `[...users].sort(...)` |
| 8 | `key={index}` | The list is sorted and filtered, so rows change position and state attaches to the wrong row | `key={user.id}` |
| 9 | `onClick={selectUser(user)}` | The function is called during render, for every row | `onClick={() => selectUser(user)}` |

Also worth mentioning: `<li>` has no `<ul>` parent, a clickable `<li>` cannot be reached
by keyboard, the input has no label, and the state has no type.

The corrected component:

```tsx
// File: UserSearchFixed.tsx
import { useEffect, useMemo, useState } from 'react';

type User = { id: number; name: string };
type SearchUsers = (query: string, signal: AbortSignal) => Promise<User[]>;

const ALL_USERS: User[] = [
  { id: 1, name: 'Ravi' },
  { id: 2, name: 'Anu' },
  { id: 3, name: 'Meera' },
  { id: 4, name: 'Annu' },
];

// Fake API. With a real backend (fix 3):
//   const response = await fetch(`/api/users?q=${encodeURIComponent(query)}`, { signal });
//   if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
//   return response.json();
const fakeSearch: SearchUsers = (query, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve(ALL_USERS.filter(user => user.name.toLowerCase().includes(query.toLowerCase())));
    }, 300);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Cancelled', 'AbortError'));
      },
      { once: true },
    );
  });

export function UserSearch({ search = fakeSearch, tickMs = 1000 }: { search?: SearchUsers; tickMs?: number }) {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [selected, setSelected] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {                                   // fix 1: the async function lives inside the effect
      try {
        const result = await search(query, controller.signal);
        if (controller.signal.aborted) return;                // fix 4: an outdated response is ignored
        setUsers(result);
        setError(null);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(loadError instanceof Error ? loadError.message : 'Search failed');   // fix 3: failures are shown
      }
    }
    void load();
    return () => controller.abort();                          // fix 4: cancel when the query changes or on unmount
  }, [query, search]);                                        // fix 2: run only when the query changes

  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value + 1), tickMs);   // fix 6: no stale value
    return () => clearInterval(timer);                        // fix 5: stop the timer on unmount
  }, [tickMs]);

  const sorted = useMemo(() => [...users].sort((a, b) => a.name.localeCompare(b.name)), [users]);   // fix 7: sort a copy

  return (
    <section>
      <label htmlFor="user-search">Search users</label>{' '}
      <input id="user-search" value={query} onChange={event => setQuery(event.target.value)} />
      <p>Open for {seconds}s</p>
      {error && <p role="alert">{error}</p>}
      <ul>
        {/* fix 8: a stable key. fix 9: pass a function instead of calling one during render. */}
        {sorted.map(user => (
          <li key={user.id}>
            <button type="button" onClick={() => setSelected(user)}>
              {user.name}
            </button>
          </li>
        ))}
      </ul>
      {selected && <p>Selected: {selected.name}</p>}
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Users</h1>
      <UserSearch />
    </main>
  );
}
```

**How to approach a debugging round**

1. Read the whole component once before changing anything. Say what it is meant to do.
2. Check every effect: is the dependency array right, is there a cleanup, can it loop?
3. Check every async call: status check, error handling, cancellation, race conditions.
4. Check state updates: mutation, stale values in closures, derived data stored in state.
5. Check the JSX: keys, handlers that are called instead of passed, missing labels.
6. Fix one problem at a time and say why it was a problem, not only what you changed.

**Follow-ups**

- **Which bug would you fix first?** The missing dependency array. It sends requests
  without end and can take down the page and the API.
- **How would you have found these in a running app?** The Network tab shows the request
  loop, the React Profiler shows constant re-renders, and the lint rule
  `react-hooks/exhaustive-deps` flags the stale `seconds`.
- **Would a test have caught it?** A test that types two queries and resolves the first
  response last catches bug 4. Unmounting the component in a test catches bug 5.

---

### C19. Build a data table that handles 10,000 rows with sorting and filtering

Asked as: "Walk me through how you would build a performant data table that handles
10,000 rows with sorting and filtering". The write-up says it tests frontend performance,
virtualisation and component architecture, and suggests starting from what should feel
fast to the user.

**Clarify first**

- Is all the data already in the browser, or does the server page, sort and filter it?
  (10,000 small rows are fine in the browser. At 1 lakh or more, do it on the server.)
- Which columns sort, and on what does the filter match?
- Does the user need selection, editing, or export? Is a paginated table acceptable?

**What should feel fast**

- Typing in the filter must never lag.
- A click on a column header should re-sort without a visible pause.
- Scrolling must stay smooth.

**Approach**

1. State is only what the user controls: the filter text, the sort column and direction,
   and the scroll position.
2. The rows on screen are derived with `useMemo`: filter first, so there are fewer rows
   to sort, then sort a copy.
3. `useDeferredValue` on the filter keeps the input responsive while the table catches
   up.
4. Only the rows near the viewport are rendered. Two spacer rows keep the scrollbar the
   right size, so it stays a real `<table>`.
5. `aria-sort` on the headers and `aria-rowcount` and `aria-rowindex` on the rows tell
   assistive technology the real size and order.

```tsx
// File: DataTable.tsx
import { useDeferredValue, useMemo, useRef, useState } from 'react';

type Player = { id: number; name: string; city: string; chips: number };
type SortKey = 'name' | 'city' | 'chips';
type Sort = { key: SortKey; direction: 'ascending' | 'descending' };

const CITIES = ['Pune', 'Delhi', 'Goa', 'Mumbai', 'Chennai'];
const PLAYERS: Player[] = Array.from({ length: 10_000 }, (_, index) => ({
  id: index + 1,
  name: `Player ${index + 1}`,
  city: CITIES[index % CITIES.length],
  chips: (index * 7919) % 10_000,
}));
const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'city', label: 'City' },
  { key: 'chips', label: 'Chips' },
];

const ROW_HEIGHT = 32;
const VIEW_HEIGHT = 320;
const EXTRA_ROWS = 5;                                        // rendered above and below the viewport
const WINDOW_SIZE = Math.ceil(VIEW_HEIGHT / ROW_HEIGHT) + EXTRA_ROWS * 2;
const collator = new Intl.Collator(undefined, { numeric: true });   // created once. "Player 2" sorts before "Player 10".

function compare(a: Player, b: Player, key: SortKey) {
  return key === 'chips' ? a.chips - b.chips : collator.compare(a[key], b[key]);
}

export function DataTable({ rows = PLAYERS }: { rows?: Player[] }) {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<Sort>({ key: 'name', direction: 'ascending' });
  const [scrollTop, setScrollTop] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const deferredFilter = useDeferredValue(filter);           // typing stays responsive while the table catches up

  // Derived, never stored: filter first, then sort a copy
  const visibleRows = useMemo(() => {
    const text = deferredFilter.trim().toLowerCase();
    const filtered = text
      ? rows.filter(row => row.name.toLowerCase().includes(text) || row.city.toLowerCase().includes(text))
      : rows;
    const sign = sort.direction === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => sign * compare(a, b, sort.key) || a.id - b.id);   // the id breaks ties
  }, [rows, deferredFilter, sort]);

  // Only the rows near the viewport are rendered
  const lastStart = Math.max(0, visibleRows.length - WINDOW_SIZE);
  const first = Math.min(lastStart, Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - EXTRA_ROWS));
  const windowRows = visibleRows.slice(first, first + WINDOW_SIZE);
  const rowsAfter = visibleRows.length - first - windowRows.length;

  const backToTop = () => {
    setScrollTop(0);
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  };

  const toggleSort = (key: SortKey) => {
    setSort(current =>
      current.key === key
        ? { key, direction: current.direction === 'ascending' ? 'descending' : 'ascending' }
        : { key, direction: 'ascending' },
    );
    backToTop();
  };

  return (
    <section>
      <label htmlFor="table-filter">Filter by name or city</label>{' '}
      <input
        id="table-filter"
        type="search"
        value={filter}
        onChange={event => {
          setFilter(event.target.value);
          backToTop();
        }}
      />
      <p role="status">
        {visibleRows.length} of {rows.length} players{filter !== deferredFilter ? ' (updating…)' : ''}
      </p>
      <div
        ref={scrollerRef}
        onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
        style={{ height: VIEW_HEIGHT, overflowY: 'auto', border: '1px solid #999' }}
      >
        <table aria-rowcount={visibleRows.length + 1} style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr aria-rowindex={1}>
              {COLUMNS.map(column => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={sort.key === column.key ? sort.direction : 'none'}
                  style={{ position: 'sticky', top: 0, background: 'white', textAlign: 'left' }}
                >
                  <button type="button" onClick={() => toggleSort(column.key)}>
                    {column.label}
                    {sort.key === column.key ? ` (${sort.direction})` : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {first > 0 && (
              <tr aria-hidden="true" style={{ height: first * ROW_HEIGHT }}>
                <td colSpan={COLUMNS.length} />
              </tr>
            )}
            {windowRows.map((row, index) => (
              <tr key={row.id} aria-rowindex={first + index + 2} style={{ height: ROW_HEIGHT }}>
                <td>{row.name}</td>
                <td>{row.city}</td>
                <td>{row.chips}</td>
              </tr>
            ))}
            {rowsAfter > 0 && (
              <tr aria-hidden="true" style={{ height: rowsAfter * ROW_HEIGHT }}>
                <td colSpan={COLUMNS.length} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {visibleRows.length === 0 && <p>No players match "{deferredFilter}".</p>}
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Players</h1>
      <DataTable />
    </main>
  );
}
```

Inspect the table in DevTools: it holds 20 data rows, not 10,000.

**Edge cases and follow-ups**

- **Why is the sorted list not in state?** It can be calculated from the rows, the filter
  and the sort. Storing it would create a second copy that can go out of date.
- **Why copy before sorting?** `sort` changes the array in place, and `rows` is a prop.
- **Why filter before sorting?** Sorting is the expensive step, so it should work on as
  few rows as possible.
- **Why one shared `Intl.Collator`?** `localeCompare` sets up locale rules on every call.
  A collator created once is much faster across the tens of thousands of comparisons in
  one sort.
- **The user is scrolled far down and then filters.** The list becomes short. The start
  of the window is clamped, and the scroll position is reset on every filter or sort
  change.
- **Server-side instead.** Sort, filter and page become request parameters. Debounce the
  filter, cancel the previous request, keep the old rows visible while loading, and put
  the sort and filter in the URL.
- **1 lakh rows in the browser.** Sorting starts to block the main thread. Move it to a
  Web Worker, or use the server.
- **Rows with different heights** need measuring. Use a library such as TanStack Virtual
  together with TanStack Table.
- **Row selection.** Keep a `Set` of selected ids, not flags inside the rows, so
  selection survives sorting and filtering.
- **Many columns.** Virtualise columns too, and let the user hide columns.
- **Is a table the right UI at all?** Pagination with 50 rows per page is simpler and
  fully accessible. Offer it if the product allows.
- **How do you prove it is fast?** Record typing and sorting in the Performance panel
  with CPU throttling, and check for long tasks and INP.

Related: [R11](02-react-hooks-state-performance.md) for the simpler virtual list,
[R36](08-react-more.md) for keyboard and screen reader support, and
[W6](09-web-apis-and-production.md) for 1 lakh records from an API.

---

## How to practise machine coding

Two of the write-ups were advice on preparing for a machine-coding round. In short: do
not solve a hundred problems, practise six patterns, and then change the requirements on
yourself.

| Pattern | What it tests | Practise with | Then change the requirement |
|---|---|---|---|
| State and user interactions | State ownership, validation, controlled inputs | [C1](04-coding-questions.md) OTP input, C13 dropdown, [R14](02-react-hooks-state-performance.md) form | Options change while open. Add multi-select. |
| Asynchronous data | Loading, errors, retries, cancellation, order of responses | [C2](04-coding-questions.md) search, [C4](04-coding-questions.md) infinite scroll, [C3](04-coding-questions.md) table | Responses arrive in the wrong order. Add retry. |
| Recursion and nested data | Rendering trees, immutable updates deep in a structure | C16 file explorer, C10 flatten | Move a folder with its children. Delete a nested item. |
| Timers and execution order | Order, cleanup, cancellation, rapid clicks | C15 progress bars, [C5](04-coding-questions.md) debounce, [J4](01-javascript.md) request pool | Run three at a time. Add pause and resume. |
| Performance | Why renders happen, when memoising helps, virtualisation | [R11](02-react-hooks-state-performance.md) big list, [R25](08-react-more.md) re-renders | 10,000 options in the dropdown. |
| Edge cases and testing | Whether the solution survives real use | The five questions below | |

Ask these five questions about every solution before you say you are done:

1. What happens when the input is empty?
2. What happens when the user clicks repeatedly?
3. What happens when the API fails?
4. What happens when the component unmounts in the middle?
5. What happens when an operation is cancelled halfway through?

If a changed requirement forces you to rewrite everything, that is the part to practise.
A solution built from small pure functions and derived state usually needs only a small
change.

**A two-day plan**

- **Day 1.** One component-heavy problem and one asynchronous problem, from an empty
  file, without looking at the solution.
- **Day 2.** One nested-data or timer problem. Then a timed mock, followed by a review of
  the edge cases you missed.

More timed exercises with rubrics: [machine-coding](../machine-coding/README.md).

---

Next: [React: effects, forms and scenarios](11-react-effects-forms-and-scenarios.md)

