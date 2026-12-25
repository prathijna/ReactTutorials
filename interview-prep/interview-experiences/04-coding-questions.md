# Coding questions from real interview experiences

Back to the [index](README.md).

These are the "build it in front of me" questions. Each one has what to clarify first,
the approach in steps, complete code, and the edge cases interviewers probe.

**How to run a block live**

Every block that starts with `// File:` is a complete file with a default `App` export.

1. Open a `react-ts` sandbox (StackBlitz or CodeSandbox), or the local Vite playground
   described in the [root README](../README.md).
2. Paste the block into `src/App.tsx`.
3. The examples use fake APIs with delays, so they work without a backend.

`[+N]` means the topic showed up N more times in the experiences you collected.

| # | Question | Repeats |
|---|---|---|
| C1 | OTP input with auto-focus and keyboard navigation | |
| C2 | Search box: debounce, cancel, and stop old responses overwriting new ones | +7 |
| C3 | Fetch an API with React + TypeScript and show it in a table | +5 |
| C4 | Instagram-style infinite scroll | +3 |
| C5 | Write `debounce` and `throttle` | +7 |
| C6 | `usePrevious`: track the previous value of a prop | +1 |
| C7 | API client that refreshes the token when several requests fail at once | +3 |
| C8 | Optimistic update with rollback | +3 |
| C9 | Protected routes and role-based access | +3 |

---

### C1. Build an OTP input with auto-focus and keyboard navigation

**Clarify first**

- How many digits? Digits only, or letters too?
- Should paste fill all boxes? Should the form submit automatically when complete?
- What does the parent need: the full code only, or every change?

**Approach**

1. State is an array of single characters, one per box.
2. Keep a ref array of the input elements so you can move focus.
3. On typing a digit: store it, focus the next box.
4. On Backspace in an empty box: clear the previous box and focus it.
5. Arrow keys move focus. Paste spreads the digits across the boxes.
6. When every box is filled, call `onComplete` with the joined code.

```tsx
// File: OtpInput.tsx
import { useRef, useState } from 'react';
import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from 'react';

type OtpInputProps = {
  length?: number;
  onComplete: (code: string) => void;
};

export function OtpInput({ length = 6, onComplete }: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(() => Array<string>(length).fill(''));
  const boxesRef = useRef<Array<HTMLInputElement | null>>([]);

  const focusBox = (index: number) => {
    const safeIndex = Math.max(0, Math.min(index, length - 1));   // stay inside the boxes
    boxesRef.current[safeIndex]?.focus();
  };

  const commit = (next: string[]) => {
    setDigits(next);
    if (next.every(digit => digit !== '')) onComplete(next.join(''));
  };

  // Write one or more digits starting at `start`, then move focus after them
  const fillFrom = (start: number, text: string) => {
    const incoming = text.replace(/\D/g, '').slice(0, length - start).split('');
    if (incoming.length === 0) return;
    const next = [...digits];
    incoming.forEach((digit, offset) => {
      next[start + offset] = digit;
    });
    commit(next);
    focusBox(start + incoming.length);
  };

  const handleChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (/\D/.test(raw)) return;                         // ignore letters and symbols
    if (raw === '') {                                   // the digit was deleted
      commit(digits.map((digit, i) => (i === index ? '' : digit)));
      return;
    }
    // A second character typed into a filled box: keep only the new one
    const current = digits[index];
    const text = current && raw.length === 2 ? raw.replace(current, '') || current : raw;
    fillFrom(index, text);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && digits[index] === '' && index > 0) {
      event.preventDefault();
      commit(digits.map((digit, i) => (i === index - 1 ? '' : digit)));   // clear the previous box
      focusBox(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();                             // stop the whole text landing in one box
    fillFrom(index, event.clipboardData.getData('text'));
  };

  return (
    <div role="group" aria-label="One-time password">
      {digits.map((digit, index) => (
        <input
          key={index}                                   // fixed list that never reorders, so an index key is fine
          ref={element => {
            boxesRef.current[index] = element;
          }}
          value={digit}
          inputMode="numeric"                           // numeric keypad on phones
          autoComplete={index === 0 ? 'one-time-code' : 'off'}   // lets phones offer the SMS code
          aria-label={`Digit ${index + 1} of ${length}`}
          autoFocus={index === 0}
          onChange={event => handleChange(index, event)}
          onKeyDown={event => handleKeyDown(index, event)}
          onPaste={event => handlePaste(index, event)}
          onFocus={event => event.target.select()}      // typing replaces the existing digit
          style={{ width: 40, height: 48, marginRight: 8, textAlign: 'center', fontSize: 20 }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [code, setCode] = useState('');
  return (
    <main>
      <h1>Enter the 6-digit code</h1>
      <OtpInput length={6} onComplete={setCode} />
      <p aria-live="polite">{code ? `Code entered: ${code}` : 'Waiting for all digits'}</p>
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why an array in state and not one string?** Each box can be empty independently, for
  example `1 _ 3`. A string cannot represent the gap cleanly.
- **Why refs for focus?** Focus is an imperative DOM action. React state cannot move the
  cursor, so you call `element.focus()`.
- **Why no `maxLength={1}`?** Phone autofill and paste put the whole code into one box.
  With `maxLength` the browser would cut it to one character before your handler sees it.
- **Backspace has two behaviours.** In a filled box the browser deletes the digit and
  `onChange` clears it. In an empty box you move back and clear the previous one.
- **Paste longer than the boxes** is cut to fit. Paste with spaces or dashes
  (`123-456`) works because non-digits are removed.
- **Accessibility.** Each box has its own `aria-label`, the group has a label, and
  `inputMode="numeric"` shows the number keypad without the problems of `type="number"`.
- **What if `length` changes?** State was created for the old length. Give the component
  `key={length}` so it remounts.
- **Follow-up: add a resend timer.** Keep `secondsLeft` in state, run a `setInterval`
  in `useEffect`, clear it in the cleanup, and disable the button until it reaches 0.
- **Follow-up: mask the digits.** Use `type="password"`.

---

### [+7] C2. Search box: prevent unnecessary API calls and stop an old response overwriting a new one

Asked as: "How do you prevent unnecessary API calls while typing in a search box?", "A
user types `anu` and then `annu`. The response for `anu` arrives last. How do you stop it
from overwriting the latest search results?", "Request cancellation with AbortController
and preventing duplicate API calls", "Debounce or useDeferredValue".

**Clarify first**

- Minimum characters before searching? What should an empty query show?
- What should the user see while loading, on error, and when nothing matches?

**Approach**

1. **Debounce**: wait 300ms after the last keystroke before calling the API.
2. **Cancel**: when the query changes, abort the request that is still in flight.
3. **Latest wins**: before saving a response, check that it belongs to the current
   request. This protects you even if the request could not be cancelled.
4. Model the UI as one state: idle, loading, success or error.

All three live in one `useEffect`. Its cleanup runs before the next effect and on
unmount, so each keystroke cancels the previous timer and the previous request.

```tsx
// File: PlayerSearch.tsx
import { useEffect, useState } from 'react';

type Player = { id: number; name: string };
type SearchFn = (query: string, signal: AbortSignal) => Promise<Player[]>;

const ALL_PLAYERS: Player[] = [
  { id: 1, name: 'Anu' },
  { id: 2, name: 'Annu' },
  { id: 3, name: 'Anup' },
  { id: 4, name: 'Ravi' },
];

// Fake API. Short queries are slow on purpose, so "anu" answers after "annu".
const fakeSearchApi: SearchFn = (query, signal) =>
  new Promise((resolve, reject) => {
    const delay = query.length <= 3 ? 1500 : 200;
    const timer = setTimeout(() => {
      resolve(ALL_PLAYERS.filter(player => player.name.toLowerCase().includes(query.toLowerCase())));
    }, delay);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Request was cancelled', 'AbortError'));
      },
      { once: true },
    );
  });

// With a real backend the function looks like this:
// const searchPlayers: SearchFn = async (query, signal) => {
//   const response = await fetch(`/api/players?search=${encodeURIComponent(query)}`, { signal });
//   if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
//   return response.json();
// };

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; term: string; players: Player[] }
  | { status: 'error'; message: string };

export function PlayerSearch({ search = fakeSearchApi, delay = 300 }: { search?: SearchFn; delay?: number }) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setState({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {              // 1. debounce
      setState({ status: 'loading' });
      try {
        const players = await search(term, controller.signal);
        if (controller.signal.aborted) return;          // 3. an old response must not win
        setState({ status: 'success', term, players });
      } catch (error) {
        if (controller.signal.aborted) return;          // a cancelled request is not an error
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Something went wrong' });
      }
    }, delay);

    return () => {
      clearTimeout(timer);                              // the user typed again before the delay ended
      controller.abort();                               // 2. cancel the request already in flight
    };
  }, [query, search, delay]);

  return (
    <section>
      <label htmlFor="player-search">Search players</label>{' '}
      <input
        id="player-search"
        type="search"
        value={query}
        onChange={event => setQuery(event.target.value)}
        autoComplete="off"
      />
      <div aria-live="polite">
        {state.status === 'idle' && <p>Type at least 2 characters.</p>}
        {state.status === 'loading' && <p>Searching…</p>}
        {state.status === 'error' && <p role="alert">Search failed: {state.message}</p>}
        {state.status === 'success' && state.players.length === 0 && <p>No players found for "{state.term}".</p>}
        {state.status === 'success' && state.players.length > 0 && (
          <ul>
            {state.players.map(player => (
              <li key={player.id}>{player.name}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Players</h1>
      <p>Type "anu", wait for "Searching…", then quickly add "n" to make "annu".</p>
      <PlayerSearch />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Does debounce alone fix the `anu` / `annu` problem?** No. Debounce reduces the number
  of requests. If the user pauses after `anu` and then types `n`, both requests are sent
  and the slow one can still arrive last. You need cancel or the latest-wins check.
- **Why check `signal.aborted` if you already abort?** Abort is a request to stop. A
  response that has already arrived, or a library that ignores the signal, can still
  resolve. The check makes the result safe either way.
- **Why is an aborted request not shown as an error?** The user did not see a failure.
  They changed their mind. `fetch` rejects with an error named `AbortError`.
- **Another way to do latest-wins:** keep a request counter in a `useRef`, increase it
  for each request, and ignore a response whose number is not the latest.
- **Duplicate calls for the same text** (type `anu`, delete, type `anu` again): cache
  results in a `Map` keyed by the query, or use TanStack Query, which removes duplicate
  requests and caches by key.
- **Why does the effect run twice in development?** React StrictMode mounts, cleans up
  and mounts again to test your cleanup. With the cleanup above, the first request is
  aborted, which is the correct behaviour.
- **Debounce vs `useDeferredValue`.** Debounce reduces network calls. `useDeferredValue`
  does not delay or reduce requests. It only lets React keep the input responsive while a
  slow list re-renders. For API calls, use debounce.
- **Trim and minimum length** avoid searching for spaces or a single letter.
- **Unmount while loading.** The cleanup aborts the request, so nothing tries to update
  state after the component is gone.

A fuller version with keyboard navigation is in
[the autocomplete exercise](../machine-coding/01-autocomplete/README.md).

---

### [+5] C3. Fetch data from an API with React + TypeScript and show it in a table

Asked as: "Practical round: API integration using React + TypeScript and rendering the
response in a table", "How do you fetch data in React?", "Loading, error, and empty
states".

**Clarify first**

- Which fields go in the table? Sorting, filtering or pagination needed?
- What should loading, failure and "no rows" look like? Is a retry button wanted?

**Approach**

1. Type the API response.
2. Model the request as one state: loading, error or success. This makes impossible
   combinations, such as loading and error together, unrepresentable.
3. Fetch in `useEffect`, check `response.ok`, and abort in the cleanup.
4. Render one branch per state, plus the empty case.

```tsx
// File: UsersTable.tsx
import { useEffect, useState } from 'react';

type User = {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: { name: string };
};

type FetchState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

const USERS_URL = 'https://jsonplaceholder.typicode.com/users';

async function getUsers(signal: AbortSignal): Promise<User[]> {
  const response = await fetch(USERS_URL, { signal });
  if (!response.ok) {
    // fetch only rejects on network failure. A 404 or 500 still resolves, so check it yourself.
    throw new Error(`Request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw new Error('Unexpected response shape');
  return data as User[];
}

export function UsersTable() {
  const [state, setState] = useState<FetchState<User[]>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);            // changing this re-runs the effect (retry)

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    getUsers(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ status: 'success', data });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' });
      });

    return () => controller.abort();
  }, [attempt]);

  if (state.status === 'loading') {
    return <p role="status">Loading users…</p>;
  }

  if (state.status === 'error') {
    return (
      <div role="alert">
        <p>Could not load users: {state.message}</p>
        <button type="button" onClick={() => setAttempt(count => count + 1)}>
          Retry
        </button>
      </div>
    );
  }

  if (state.data.length === 0) {
    return <p>No users found.</p>;
  }

  return (
    <table>
      <caption>Users ({state.data.length})</caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Email</th>
          <th scope="col">Phone</th>
          <th scope="col">Company</th>
        </tr>
      </thead>
      <tbody>
        {state.data.map(user => (
          <tr key={user.id}>
            <td>{user.name}</td>
            <td>{user.email}</td>
            <td>{user.phone}</td>
            <td>{user.company.name}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function App() {
  return (
    <main>
      <h1>Users</h1>
      <UsersTable />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why one `state` object instead of `isLoading`, `error` and `data`?** Three separate
  values can disagree, for example `isLoading` true with an old error still set. A union
  type allows only valid combinations, and TypeScript knows `data` exists only in
  `success`.
- **Why does a 404 not go to `catch`?** `fetch` rejects only when no response arrives
  (offline, DNS, CORS). Any HTTP response resolves, so you check `response.ok`.
- **Is `data as User[]` safe?** No. It only tells the compiler to trust you. For real
  safety, validate at runtime with a type guard or a schema library. See
  [P7](05-project-typescript-accessibility.md).
- **A field is missing in one row** (`company` is `null`): `user.company.name` crashes
  the whole table. Use `user.company?.name ?? '-'` and make the type honest:
  `company: { name: string } | null`.
- **Add a timeout:** `fetch(url, { signal: AbortSignal.timeout(8000) })`, or combine it
  with your own controller.
- **Add sorting.** Keep `sortKey` and `direction` in state and derive the sorted rows
  with `useMemo`. Do not store the sorted array in state, because it would be a second
  copy of the same data.
- **Add pagination.** Server-side: put `page` in state and in the effect's dependency
  array. Client-side: `rows.slice(start, start + pageSize)`.
- **What would you use in a real project?** TanStack Query or RTK Query, which add
  caching, retries, deduplication and refetching, so you do not hand-write this effect.
- **Accessibility.** A real `<table>` with `<caption>` and `<th scope="col">` lets screen
  readers announce the headers. Loading uses `role="status"` and errors use `role="alert"`.

---

### [+3] C4. Implement Instagram-style infinite scrolling

**Clarify first**

- Is the API paginated by page number or by cursor?
- Is a "Load more" button acceptable as a fallback? How long can the list get?

**Approach**

1. Keep `posts`, `nextPage` (or cursor) and a status in state.
2. Put an empty "sentinel" `div` after the list.
3. Watch the sentinel with `IntersectionObserver`. When it becomes visible, load the next
   page and append it.
4. Guard against loading twice at the same time, stop when there are no more pages, and
   disconnect the observer in the cleanup.

```tsx
// File: InfiniteFeed.tsx
import { useCallback, useEffect, useRef, useState } from 'react';

type Post = { id: number; title: string };
type Page = { items: Post[]; nextPage: number | null };
type LoadPage = (page: number) => Promise<Page>;

const PAGE_SIZE = 10;
const TOTAL_POSTS = 45;

// Fake paginated API so the example runs without a backend
const fetchPosts: LoadPage = page =>
  new Promise(resolve => {
    setTimeout(() => {
      const start = page * PAGE_SIZE;
      const count = Math.min(PAGE_SIZE, TOTAL_POSTS - start);
      const items = Array.from({ length: count }, (_, i) => ({ id: start + i + 1, title: `Post ${start + i + 1}` }));
      resolve({ items, nextPage: start + PAGE_SIZE < TOTAL_POSTS ? page + 1 : null });
    }, 600);
  });

export function InfiniteFeed({ loadPage = fetchPosts }: { loadPage?: LoadPage }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [nextPage, setNextPage] = useState<number | null>(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isLoadingRef = useRef(false);                   // blocks a second load while one is running

  const loadMore = useCallback(async () => {
    if (isLoadingRef.current || nextPage === null) return;
    isLoadingRef.current = true;
    setStatus('loading');
    try {
      const page = await loadPage(nextPage);
      setPosts(previous => [...previous, ...page.items]);   // append, never replace
      setNextPage(page.nextPage);
      setStatus('idle');
    } catch {
      setStatus('error');
    } finally {
      isLoadingRef.current = false;
    }
  }, [nextPage, loadPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || nextPage === null) return;         // no more pages: stop observing

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: '200px' },                          // start loading shortly before the bottom
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, nextPage]);

  return (
    <section>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {posts.map(post => (
          <li key={post.id} style={{ padding: 32, borderBottom: '1px solid #ddd' }}>
            {post.title}
          </li>
        ))}
      </ul>
      {status === 'loading' && <p role="status">Loading more…</p>}
      {status === 'error' && (
        <p role="alert">
          Could not load posts.{' '}
          <button type="button" onClick={() => void loadMore()}>
            Retry
          </button>
        </p>
      )}
      {nextPage === null && <p>You have reached the end.</p>}
      <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Feed</h1>
      <InfiniteFeed />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why `IntersectionObserver` instead of a scroll listener?** A scroll handler fires many
  times per second on the main thread and needs throttling and manual position maths. The
  observer is called by the browser only when visibility changes.
- **Why a ref for `isLoading` and not state?** The observer can fire twice before React
  re-renders. A ref changes immediately, so the second call is blocked.
- **The first page does not fill the screen.** The sentinel stays visible, so no new
  "became visible" event would fire. Here the effect re-runs when `nextPage` changes, and
  a new observer reports the current visibility straight away, so the next page loads.
- **Why does an error not retry forever?** After a failure `nextPage` does not change, so
  the effect does not re-run. The user presses Retry.
- **Duplicate items.** With page numbers, a new post added at the top shifts every page
  and one item appears twice. Use cursor pagination (`?after=lastId`), and remove
  duplicates by id as a safety net.
- **Thousands of rows make scrolling slow.** Every loaded row stays in the DOM. Use list
  virtualization (`react-window`, TanStack Virtual), which renders only the visible rows.
- **Back button.** Users expect to return to the same position. Cache the loaded pages
  (TanStack Query's `useInfiniteQuery` does this) and restore the scroll position.
- **Accessibility.** Infinite scroll makes the footer unreachable and is hard for
  keyboard and screen-reader users. Offer a "Load more" button as an alternative.
- **Images cause layout jumps.** Reserve space with `width`/`height` or `aspect-ratio`,
  and use `loading="lazy"`.

The timed exercise version is in
[machine-coding/02-infinite-scroll](../machine-coding/02-infinite-scroll/README.md).

---

### [+7] C5. Write `debounce` and `throttle` from scratch

Asked as: "debouncing/throttling", "prevent unnecessary API calls while typing",
"Debounce or useDeferredValue". The simple versions and the comparison table are in
[J7](01-javascript.md). This is the fuller version interviewers ask for next: a leading
option and `cancel` for debounce, and a trailing call for throttle.

```js
function debounce(fn, delay, { leading = false } = {}) {
  let timer = null;
  function debounced(...args) {
    const callNow = leading && timer === null;       // leading: run on the first call of a burst
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (!leading) fn.apply(this, args);            // trailing: run after the burst ends
    }, delay);
    if (callNow) fn.apply(this, args);
  }
  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  return debounced;
}

function throttle(fn, interval) {
  let lastRun = 0;
  let timer = null;
  let lastArgs = null;
  return function throttled(...args) {
    const remaining = interval - (Date.now() - lastRun);
    if (remaining <= 0) {                             // enough time has passed: run now
      clearTimeout(timer);
      timer = null;
      lastRun = Date.now();
      fn.apply(this, args);
      return;
    }
    lastArgs = args;                                  // remember the newest call
    if (timer === null) {
      timer = setTimeout(() => {                      // trailing call, so the final event is not lost
        timer = null;
        lastRun = Date.now();
        fn.apply(this, lastArgs);
      }, remaining);
    }
  };
}

const out = [];

const search = debounce(query => out.push(`search:${query}`), 30);
search('a');
search('an');
search('anu');                                   // only this one runs, 30ms after the last call

const pay = debounce(() => out.push('pay'), 30, { leading: true });
pay();                                           // runs immediately
pay();
pay();                                           // ignored: still inside the 30ms window

const track = throttle(position => out.push(`scroll:${position}`), 50);
track(1);                                        // runs immediately
track(2);
track(3);                                        // 2 is dropped, 3 runs as the trailing call

const cancelled = debounce(() => out.push('never'), 30);
cancelled();
cancelled.cancel();                              // the pending call never runs

console.log(out);                                // ['pay', 'scroll:1']
setTimeout(() => console.log(out), 120);         // ['pay', 'scroll:1', 'search:anu', 'scroll:3']
```

**Edge cases and follow-ups**

- **Why a regular function and not an arrow for the wrapper?** So `this` is whatever the
  caller used, and `fn.apply(this, args)` passes it on.
- **What does the debounced function return?** Nothing useful, because the real call
  happens later. If the caller needs the result, return a promise.
- **Why keep `lastArgs` in throttle?** The trailing call should use the newest
  arguments, such as the final scroll position, not the first ones that were blocked.
- **Using it in React.** Create it once and clean up:
  `const save = useMemo(() => debounce(onSave, 500), [onSave])` and
  `useEffect(() => save.cancel, [save])`. Creating it in the component body makes a new
  timer on every render.
- **Throttle for animation.** For scroll-linked visuals use `requestAnimationFrame`
  instead of a fixed interval, so you run once per frame.
- **Add `flush`.** Store the last arguments and call `fn` immediately, then clear the
  timer. Useful for "save now" before the page closes.

---

### [+1] C6. `usePrevious`: track the previous value of a prop

Asked as: "How do you track the previous value of a prop, and why can storing it in state
cause extra renders?"

**Say this:** "I keep the previous value in a ref and update the ref in an effect. Effects
run after the render, so while rendering, the ref still holds the value from the previous
render. Changing a ref does not trigger a render. If I stored it in state and set it in an
effect, every prop change would cause two renders: one for the new prop and another for
the `setState`."

```tsx
// File: usePrevious.tsx
import { useEffect, useRef, useState } from 'react';

export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;              // runs after the render has been committed
  });
  return ref.current;                 // so during render this is still the previous render's value
}

export function PriceTag({ price }: { price: number }) {
  const previous = usePrevious(price);
  const trend = previous === undefined || previous === price ? 'no change' : price > previous ? 'up' : 'down';
  return (
    <p>
      Price: {price} (was {previous ?? 'not set'}, {trend})
    </p>
  );
}

// When you need "the last different value" even if the component re-renders for other reasons
export function PriceTrend({ price }: { price: number }) {
  const [lastPrice, setLastPrice] = useState(price);
  const [trend, setTrend] = useState<'up' | 'down' | 'no change'>('no change');
  if (price !== lastPrice) {
    // Setting state during render: React throws this render away and re-runs it at once, before painting
    setLastPrice(price);
    setTrend(price > lastPrice ? 'up' : 'down');
  }
  return <p>Trend: {trend}</p>;
}

export default function App() {
  const [price, setPrice] = useState(100);
  const [, forceRender] = useState(0);
  return (
    <main>
      <PriceTag price={price} />
      <PriceTrend price={price} />
      <button type="button" onClick={() => setPrice(p => p + 10)}>Raise</button>{' '}
      <button type="button" onClick={() => setPrice(p => p - 10)}>Lower</button>{' '}
      <button type="button" onClick={() => forceRender(n => n + 1)}>Re-render without changing price</button>
    </main>
  );
}
```

**Edge cases and follow-ups**

- **What does `usePrevious` return on the first render?** `undefined`, because there is no
  earlier render.
- **The trap: it is "the value from the previous render", not "the previous different
  value".** If the component re-renders for another reason, the effect has already stored
  the current value, so previous equals current. In the demo, press "Re-render without
  changing price": `PriceTag` switches to "no change" but `PriceTrend` keeps its trend.
- **Why not read or write the ref during render?** Render must be pure. React can run a
  render and throw it away, so a ref changed during render can end up wrong.
- **The state-plus-effect version and why it is worse:**

```tsx
function PriceTagSlow({ price }: { price: number }) {
  const [previous, setPrevious] = useState<number>();
  useEffect(() => {
    setPrevious(price);               // render with new price → effect → setState → second render
  }, [price]);
  return <p>{price} (was {previous})</p>;
}
```

  It renders twice per change, and after the second render `previous` already equals the
  current price, so it does not even answer the question.
- **Do you need the previous value at all?** Often not. To react to a change, put the
  value in an effect's dependency array. To reset state when a prop changes, give the
  component a `key`.

---

### [+3] C7. API client that refreshes the token when several requests fail at once

Asked as: "Axios interceptors and token refresh when several requests fail at once",
"When should an application use a refresh token, and how can token expiry be handled?"

**The problem:** the access token expires. Five requests are in flight and all return
401. If each one calls the refresh endpoint, you send five refresh calls. With rotating
refresh tokens, the first call invalidates the token the other four are using, and the
user is logged out.

**Approach**

1. On a 401, start one refresh and store its promise.
2. Every other request that gets a 401 waits for that same promise.
3. When it resolves, each request retries once with the new token.
4. If the refresh fails, clear the session and send the user to login, once.

```ts
// File: apiClient.ts
let accessToken: string | null = null;               // kept in memory, not in localStorage
let refreshPromise: Promise<string> | null = null;   // shared by every request waiting for a new token
let onSessionExpired: () => void = () => {};

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;                         // for example: clear the user and go to /login
}

async function requestNewToken(): Promise<string> {
  // The refresh token lives in an httpOnly cookie, so JavaScript never reads it
  const response = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
  if (!response.ok) throw new Error('Session expired');
  const data = (await response.json()) as { accessToken: string };
  accessToken = data.accessToken;
  return data.accessToken;
}

function refreshOnce(): Promise<string> {
  if (!refreshPromise) {
    // The first 401 starts the refresh. Every other 401 waits for this same promise.
    refreshPromise = requestNewToken()
      .catch((error: unknown) => {
        accessToken = null;
        onSessionExpired();
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const send = (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(url, { ...init, headers, credentials: 'include' });
  };

  const tokenUsed = accessToken;
  const response = await send(tokenUsed);
  if (response.status !== 401) return response;

  // Another request may already have refreshed the token while this one was in flight
  const alreadyRefreshed = accessToken !== null && accessToken !== tokenUsed;
  const newToken = alreadyRefreshed ? accessToken : await refreshOnce();
  return send(newToken);                              // retry once. A second 401 is returned, not retried.
}
```

The same idea with Axios interceptors:

```ts
api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  async error => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) return Promise.reject(error);
    original._retry = true;                           // never retry the same request twice
    const token = await refreshOnce();                // shared promise, as above
    original.headers.Authorization = `Bearer ${token}`;
    return api(original);
  },
);
```

**Edge cases and follow-ups**

- **Infinite loop.** If the refresh call goes through the same interceptor and returns
  401, it triggers another refresh. Call the refresh endpoint with plain `fetch` or a
  separate Axios instance, and retry each request only once.
- **Why access token and refresh token?** The access token is short-lived (minutes), so a
  stolen one is useful only briefly. The refresh token is long-lived, stored more safely,
  and used only to get new access tokens.
- **Where do you store them?** Refresh token in an `httpOnly`, `Secure`, `SameSite`
  cookie, which JavaScript cannot read, so XSS cannot steal it. Access token in memory.
  `localStorage` is readable by any script on the page.
- **The page is refreshed and the in-memory token is gone.** On startup, call the refresh
  endpoint once. The cookie is sent automatically and you get a new access token.
- **Refresh before expiry instead of after a 401?** You can decode the token's `exp` and
  refresh a minute early. Keep the 401 path anyway, because clocks differ and tokens can
  be revoked.
- **Several tabs.** Each tab has its own memory. Use a `BroadcastChannel` or the
  `storage` event so a logout in one tab logs out the others.
- **401 vs 403.** 401 means "not authenticated", so refresh or log in. 403 means
  "authenticated but not allowed", so refreshing will not help. Show "no access".
- **Cookies bring CSRF risk.** Use `SameSite` cookies and a CSRF token for
  state-changing requests.

---

### [+3] C8. Optimistic update with rollback

Asked as: "How do you roll back an optimistic update that fails?"

**Say this:** "An optimistic update changes the UI before the server confirms, so the app
feels instant. I apply the change to local state, send the request, and if it fails I undo
that one change and tell the user. I undo by applying the opposite change with a
functional state update rather than restoring an old copy of the whole list, so I do not
wipe out other changes that happened in the meantime."

```tsx
// File: OptimisticLikes.tsx
import { useState } from 'react';

type Post = { id: number; title: string; liked: boolean; likes: number };
type SaveLike = (postId: number, liked: boolean) => Promise<void>;

const INITIAL_POSTS: Post[] = [
  { id: 1, title: 'Final table highlights', liked: false, likes: 12 },
  { id: 2, title: 'Friday tournament results', liked: true, likes: 40 },
];

// Fake API: every second call fails, so you can watch the rollback
let callCount = 0;
const fakeSaveLike: SaveLike = (postId, liked) =>
  new Promise((resolve, reject) => {
    callCount += 1;
    const shouldFail = callCount % 2 === 0;
    setTimeout(() => {
      if (shouldFail) reject(new Error(`Could not save liked=${liked} for post ${postId}`));
      else resolve();
    }, 800);
  });

export function PostList({ saveLike = fakeSaveLike }: { saveLike?: SaveLike }) {
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [savingIds, setSavingIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const applyLike = (postId: number, liked: boolean) =>
    setPosts(current =>
      current.map(post => (post.id === postId ? { ...post, liked, likes: post.likes + (liked ? 1 : -1) } : post)),
    );

  const toggleLike = async (post: Post) => {
    const nextLiked = !post.liked;
    setError(null);
    applyLike(post.id, nextLiked);                          // 1. update the screen immediately
    setSavingIds(ids => [...ids, post.id]);
    try {
      await saveLike(post.id, nextLiked);                   // 2. tell the server
    } catch {
      applyLike(post.id, !nextLiked);                       // 3. failed: undo only this change
      setError(`Could not update "${post.title}". Your change was undone.`);
    } finally {
      setSavingIds(ids => ids.filter(id => id !== post.id));
    }
  };

  return (
    <section>
      {error && <p role="alert">{error}</p>}
      <ul>
        {posts.map(post => (
          <li key={post.id}>
            {post.title}{' '}
            <button
              type="button"
              aria-pressed={post.liked}
              disabled={savingIds.includes(post.id)}        // no second click while this one is saving
              onClick={() => void toggleLike(post)}
            >
              {post.liked ? 'Unlike' : 'Like'} ({post.likes})
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  return (
    <main>
      <h1>Posts</h1>
      <p>Every second click fails after 800ms and is rolled back.</p>
      <PostList />
    </main>
  );
}
```

**Edge cases and follow-ups**

- **Why not save a copy of `posts` and restore it on failure?** While the request was in
  flight, the user may have liked another post. Restoring the old array would undo that
  too. Undoing only the one change keeps everything else.
- **Rapid double clicks.** Two requests for the same post can finish in either order.
  Here the button is disabled while saving. Alternatives are to cancel the earlier
  request or to ignore responses that are not the latest.
- **The server returns a different value** (the real count is 57, not 13). After success,
  replace the optimistic value with the server response, or refetch.
- **When not to be optimistic.** Payments, deletes that cannot be undone, and anything
  where a wrong "success" would mislead the user. Show a spinner and wait.
- **Tell the user.** A silent rollback looks like a bug. Show a message and, where it
  makes sense, a Retry action.
- **With TanStack Query:** save the previous cache in `onMutate`, restore it in `onError`,
  and refetch in `onSettled`.

```tsx
const mutation = useMutation({
  mutationFn: updateTodo,
  onMutate: async newTodo => {
    await queryClient.cancelQueries({ queryKey: ['todos'] });        // stop refetches overwriting us
    const previous = queryClient.getQueryData(['todos']);            // snapshot
    queryClient.setQueryData(['todos'], (old: Todo[] = []) =>
      old.map(todo => (todo.id === newTodo.id ? newTodo : todo)),
    );
    return { previous };                                             // passed to onError as context
  },
  onError: (_error, _newTodo, context) => {
    queryClient.setQueryData(['todos'], context?.previous);          // roll back
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['todos'] }),   // sync with the server
});
```

- **React 19** adds `useOptimistic`, which shows a temporary value while an async action
  runs and returns to the real state automatically when it ends.

---

### [+3] C9. Protected routes and role-based access (RBAC)

Asked as: "How do protected routes handle unauthenticated users?", "How would you
implement Role-Based Access Control in React?", "How should the UI update when a user's
permissions or role changes?"

**Approach**

1. Keep the user (with role) in an auth context.
2. A `ProtectedRoute` wrapper checks the user. Not logged in: redirect to `/login` and
   remember the page they wanted. Logged in but wrong role: redirect to a 403 page.
3. A `Can` component shows or hides individual buttons by permission.
4. Because the checks read from context, the UI updates by itself when the user or role
   changes.

Needs `react-router-dom` (version 6) in the sandbox.

```tsx
// File: ProtectedRoute.tsx
import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';

type Role = 'admin' | 'viewer';
type Permission = 'player:read' | 'player:edit' | 'player:delete';
type User = { name: string; role: Role };
type AuthContextValue = { user: User | null; login: (user: User) => void; logout: () => void };

const PERMISSIONS: Record<Role, Permission[]> = {
  admin: ['player:read', 'player:edit', 'player:delete'],
  viewer: ['player:read'],
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children, initialUser = null }: { children: ReactNode; initialUser?: User | null }) {
  const [user, setUser] = useState<User | null>(initialUser);
  const value = useMemo<AuthContextValue>(() => ({ user, login: setUser, logout: () => setUser(null) }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

// Route guard: checks login first, then role
export function ProtectedRoute({ allowedRoles }: { allowedRoles?: Role[] }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    // Remember where they were going, so login can send them back
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/forbidden" replace />;
  }
  return <Outlet />;                                    // render the nested route
}

// Element guard: show or hide one piece of UI by permission
export function Can({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  const { user } = useAuth();
  const allowed = user ? PERMISSIONS[user.role].includes(permission) : false;
  return <>{allowed ? children : fallback}</>;
}

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const loginAs = (role: Role) => {
    login({ name: role === 'admin' ? 'Asha' : 'Vikram', role });
    navigate(from, { replace: true });                  // back to the page they asked for
  };
  return (
    <main>
      <h1>Log in</h1>
      <button type="button" onClick={() => loginAs('viewer')}>Log in as viewer</button>{' '}
      <button type="button" onClick={() => loginAs('admin')}>Log in as admin</button>
    </main>
  );
}

function PlayersPage() {
  const { user, logout } = useAuth();
  return (
    <main>
      <h1>Players</h1>
      <p>Signed in as {user?.name} ({user?.role})</p>
      <Can permission="player:edit" fallback={<p>You can only view players.</p>}>
        <button type="button">Edit player</button>
      </Can>
      <p><Link to="/admin">Admin settings</Link></p>
      <button type="button" onClick={logout}>Log out</button>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forbidden" element={<h1>403: you do not have access to this page</h1>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<PlayersPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<h1>Admin settings</h1>} />
      </Route>
      <Route path="*" element={<h1>404: page not found</h1>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
```

**Edge cases and follow-ups**

- **Is hiding a button real security?** No. Anyone can call the API directly or edit the
  JavaScript. The server must check permissions on every request. Frontend checks are
  for user experience only.
- **The login page flashes on refresh.** On reload the user is unknown until the session
  check finishes. Add a third state, `checking`, and show a loader instead of redirecting
  until you know.
- **Why `replace` on the redirect?** Without it, pressing Back returns to the protected
  URL, which redirects to login again, and the user is stuck in a loop.
- **Roles vs permissions.** Check permissions (`player:edit`) in components, and map roles
  to permissions in one place. Adding a new role then needs no component changes.
- **How does the UI update when the role changes?** Role and permissions live in context
  or a store, so every guard re-renders when they change. To learn about the change:
  refetch the user on window focus or on an interval, push it over a WebSocket, or treat a
  403 from the API as a signal to refetch permissions.
- **The role is removed while the user is on that page.** The route guard re-runs and
  redirects. Also handle the 403 from any request already in flight.
- **Hide or disable?** Hide what the user should not know about. Disable, with an
  explanation, what they could get access to.
- **Lazy-load admin pages** with `React.lazy`, so their code is not downloaded by users
  who cannot open them. This is an optimisation, not security.
- **Open redirect.** If the "return to" address comes from a URL query parameter, accept
  only paths inside your own site.

---

Next: [Project, TypeScript and accessibility](05-project-typescript-accessibility.md)
