# Project, TypeScript and accessibility questions from real interview experiences

Back to the [index](README.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- `js` blocks run as they are with `node` or in the browser console.
- Blocks that start with `// File:` are complete. The `.tsx` one goes into `src/App.tsx`
  of a `react-ts` sandbox.

| # | Question | Repeats |
|---|---|---|
| P1 | A challenging production issue, and defending your project decisions | +3 |
| P2 | Debugging a production error that never shows in the console | +1 |
| P3 | Why React applications use `.env` files | +1 |
| P4 | Building responsive layouts | +1 |
| P5 | Folder structure | +1 |
| P6 | TypeScript vs JavaScript | +1 |
| P7 | Typing an API response so the compiler catches a missing field | +3 |
| P8 | What an accessible autocomplete needs beyond keyboard support | +1 |
| P9 | Tell me about yourself, your project, your role, and what you have worked with | +1 |

---

### [+3] P1. Describe a challenging production issue you faced and how you resolved it

Asked as: "Describe a challenging production issue you faced and how you resolved it",
"Project discussion: implementation choices, architecture decisions, and the reasoning
behind them".

Interviewers are not grading the bug. They are checking how you think: whether you
investigate with evidence, whether you understand the root cause, and what you changed so
it does not happen again. One of the people whose experience you collected said it
directly: they were trying to understand how the candidate thinks while building
applications.

**Structure your answer in five parts (about two minutes)**

1. **Situation.** What the feature was, who was affected, and how bad it was.
2. **Investigation.** How you narrowed it down: what you checked, in what order, and what
   evidence ruled things out.
3. **Root cause.** The actual technical reason, in one or two sentences.
4. **Fix.** The short-term fix and the proper fix, if they were different.
5. **Prevention and result.** The test, alert or process you added, and a number if you
   have a real one.

**A template to fill with your own story**

> "On [feature], users reported [symptom], but only [condition, for example on slow
> networks or for accounts with many records]. I could not reproduce it locally at first,
> so I [checked the error monitoring / compared the network requests / added logging].
> That showed [evidence]. The root cause was [cause, for example two requests finishing
> out of order, so older data replaced newer data]. I fixed it by [fix, for example
> cancelling the outdated request in the effect cleanup]. To stop it coming back I added
> [a test that delays the first response / an alert]. After the release [what changed]."

Use a real issue from your own work. Do not invent one or borrow numbers: a follow-up
question will expose it. Your project notes are in
[PROJECT-PRIMARY-PLUS.md](../PROJECT-PRIMARY-PLUS.md), and more behavioural questions are
in the [behavioural question bank](../question-bank/08-behavioral.md).

**Kinds of issue that make a good story**

| Category | Typical root cause |
|---|---|
| Stale or wrong data on screen | Race between requests, cache not invalidated |
| Works locally, fails in production | Environment config, missing env variable, CORS, minified build |
| Page gets slower over time | Listener or timer not cleaned up (memory leak) |
| Slow screen | Too many re-renders, huge list, large bundle |
| Only some users | Browser version, timezone or locale, permissions, unusual data |
| After a release | Old cached bundle still loading, API contract changed |

**Tricky follow-ups**

- **"What was your part, exactly?"** Say what you did, what the team did, and what you
  only observed. "I" for your work, "we" for the team's.
- **"What would you do differently?"** Have one honest answer, such as adding monitoring
  earlier or writing the test first.
- **"How did you know the fix worked?"** A measurement, the error rate dropping, or a
  test that failed before and passes now.
- **"Why did the tests not catch it?"** Explain the gap and how you closed it.
- **"Was a rollback possible?"** Showing that you stabilise first and fix properly
  second is a good sign.

**Defending a project decision**

For "why did you choose X?", answer in this order:

1. **Context.** The requirement or constraint that mattered.
2. **Options.** Two or three you considered.
3. **Decision.** What you picked and the main reason.
4. **Trade-off.** What you gave up.
5. **Hindsight.** Whether you would choose the same again.

Example shape: "We needed server data shared across many screens. We considered keeping
it in Redux or using a query library. We chose the query library because caching and
refetching came built in, and the trade-off was one more dependency and a new pattern for
the team to learn."

Be ready for: why this state management, why this folder structure, how errors are
handled, how the app is deployed, how you test, and what you would change in the
architecture.

---

### [+1] P2. How do you debug a production error that never shows in the browser console?

**Say this:** "First I work out why nothing is logged. I cannot see a user's console
anyway, and the error may be swallowed by a `catch`, may be a logic bug that throws
nothing, or may happen in a worker or an iframe. So I rely on tooling instead of the
console: error monitoring with source maps, global handlers for uncaught errors and
unhandled promise rejections, and an error boundary that reports rendering errors. Then I
narrow it down. Which release introduced it, which users, browsers and data are affected,
and what the network requests returned. If users are badly affected I roll back first and
investigate after. If I still cannot reproduce it, I add targeted logging and wait for
the next occurrence."

A checklist, in order:

1. **Scope.** Who is affected, since when, and what changed in that release?
2. **Stabilise.** Roll back or turn off the feature flag if the impact is high.
3. **Monitoring.** Error tracker, stack trace through source maps, breadcrumbs before the
   error.
4. **Network.** Failed or slow requests, unexpected response shapes, a HAR file from the
   user.
5. **Environment.** Browser and version, extensions, timezone, locale, account data.
6. **Reproduce.** Production build locally, same data, throttled network and CPU.
7. **Instrument.** Add logging around the suspect code and release it.
8. **Fix and prevent.** A test that reproduces it, and an alert.

Why an error can be invisible:

| Reason | Example |
|---|---|
| Swallowed | `catch (e) {}` or `.catch(() => [])` hides the failure |
| No exception at all | Wrong calculation, wrong data shown, a request never sent |
| Different context | Thrown inside a web worker, service worker or iframe |
| Failed request treated as empty | The UI shows "No results" instead of an error |
| Only on the user's machine | You never see their console |

Catch what would otherwise be lost:

```ts
// Uncaught errors anywhere on the page
window.addEventListener('error', event => {
  report({ message: event.message, source: event.filename, line: event.lineno, stack: event.error?.stack });
});

// Promises that rejected with no .catch
window.addEventListener('unhandledrejection', event => {
  report({ message: String(event.reason), stack: event.reason?.stack });
});
```

Rendering errors need an error boundary, which must be a class component:

```tsx
// File: ErrorBoundary.tsx
import { Component, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

type Props = { children: ReactNode; onError?: (error: Error, info: ErrorInfo) => void };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };                                   // switch to the fallback UI
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info);                  // send to your error monitoring
  }

  render() {
    if (this.state.error) {
      return (
        <div role="alert">
          <p>Something went wrong in this section.</p>
          <button type="button" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Profile({ broken }: { broken: boolean }) {
  if (broken) throw new Error('Player data is missing a name');   // stands in for a real rendering bug
  return <p>Player: Anu</p>;
}

export default function App() {
  const [broken, setBroken] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setBroken(value => !value)}>
        {broken ? 'Fix the data' : 'Break the data'}
      </button>
      <ErrorBoundary onError={error => console.log('reported:', error.message)}>
        <Profile broken={broken} />
      </ErrorBoundary>
      <p>The rest of the page still works.</p>
    </main>
  );
}
```

Click "Break the data": only the section inside the boundary is replaced by the fallback,
and the error is reported. Click "Fix the data" and then "Try again" to recover.

**Tricky follow-ups**

- **What do error boundaries not catch?** Errors in event handlers, in asynchronous code
  such as `setTimeout` and promises, during server rendering, and in the boundary itself.
  Those need `try`/`catch` and the global handlers above.
- **The stack trace is unreadable** (`a.b is not a function at main.3f2a.js:1:5123`).
  Upload source maps to the monitoring tool, privately, so traces map back to your code.
- **How do you tell which release caused it?** Tag every error with the build version,
  and compare the first-seen time with the deploy time.
- **Users still load the old bundle after a deploy.** Cached HTML points at chunks that no
  longer exist, which shows up as chunk load errors. Use hashed file names, do not cache
  `index.html`, and prompt for a reload.
- **Privacy.** Do not log passwords, tokens or personal data. Strip them before sending.
- **Where should boundaries go?** One at the top so the app never shows a blank page, and
  one around each independent section so a single failure stays local.

---

### [+1] P3. Why do React applications use `.env` files?

**Say this:** "They keep configuration that changes between environments out of the code:
the API base URL, feature flags, analytics ids. The same code can then run in
development, staging and production with different values, and the real values are not
committed to Git. The important catch in a frontend app is that these values are read at
build time and embedded in the JavaScript bundle, so anyone can see them. A `.env` file in
a React app is for configuration, never for secrets."

| Tool | Prefix that exposes a variable to the browser | How you read it |
|---|---|---|
| Vite | `VITE_` | `import.meta.env.VITE_API_URL` |
| Create React App | `REACT_APP_` | `process.env.REACT_APP_API_URL` |
| Next.js | `NEXT_PUBLIC_` (without it, the variable is server-only) | `process.env.NEXT_PUBLIC_API_URL` |

| File | Used for | Commit it? |
|---|---|---|
| `.env` | Defaults for every environment | Yes, if it has no real values |
| `.env.development`, `.env.production` | Values for one mode | Yes, if not sensitive |
| `.env.local` | Your machine only. Overrides the others. | No. Add to `.gitignore`. |
| `.env.example` | Lists the variable names with dummy values | Yes |

```ts
// src/config.ts: read and check the values in one place, so a missing one fails at startup
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
  enableChat: import.meta.env.VITE_ENABLE_CHAT === 'true',
  pageSize: Number(import.meta.env.VITE_PAGE_SIZE ?? '20'),
};
```

Every value is a string, which causes a classic bug:

```js
const env = { VITE_ENABLE_CHAT: 'false', VITE_PAGE_SIZE: '20' };   // what the build tool gives you

Boolean(env.VITE_ENABLE_CHAT);           // true    ('false' is a non-empty string)
env.VITE_ENABLE_CHAT === 'true';         // false   (compare with the string instead)
env.VITE_PAGE_SIZE + 5;                  // '205'
Number(env.VITE_PAGE_SIZE) + 5;          // 25
```

**Tricky follow-ups**

- **Can I put an API secret in `.env`?** Not in a frontend app. Anything the browser can
  read is public. Secrets stay on a backend, and the browser calls that backend.
- **I changed `.env` and nothing happened.** Values are read when the dev server starts
  or the app is built. Restart or rebuild.
- **Why is my variable `undefined`?** Usually the prefix is missing, the file is in the
  wrong folder, or the server was not restarted.
- **Build once, deploy to many environments.** Build-time values force one build per
  environment. The alternative is runtime config: a small `config.json` fetched at
  startup, or values injected into `index.html` by the server.
- **A secret was committed by mistake.** Removing the file is not enough, because it
  stays in Git history. Rotate the key.
- **Next.js: `.env.local` vs `.env.production`.** Next.js loads `.env.production` for
  `next build` and `next start`, and `.env.development` for `next dev`. `.env.local` is
  loaded in both, overrides them, and is meant for values specific to your machine, so
  it is not committed. Real environment variables set on the server win over every file.
  Only names starting with `NEXT_PUBLIC_` reach the browser, and they are fixed into the
  bundle at build time. Everything else is available on the server only.
- **Type safety.** Declare the variables in an `ImportMetaEnv` interface so a typo in the
  name is a compile error.

---

### [+1] P4. How do you build responsive layouts for different screen sizes?

**Say this:** "I start mobile-first: the base CSS is the small-screen layout, and
`min-width` media queries add columns as space allows. I use flexbox and grid with
relative units so the layout stretches by itself, and I add breakpoints where the content
starts to look wrong, not at specific device sizes. For reusable components I use
container queries, so a card adapts to the space it is given, not to the whole screen.
Images get `max-width: 100%` and `srcset`. I keep responsiveness in CSS, not JavaScript,
and I test with real content, zoom and a real phone."

```css
/* Fluid grid: as many 240px-or-wider columns as fit. No media query needed. */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
}

/* Mobile first: one column by default, a sidebar when there is room */
.layout {
  display: grid;
  grid-template-columns: 1fr;
}
@media (min-width: 768px) {
  .layout {
    grid-template-columns: 240px 1fr;
  }
}

/* Sizes that scale smoothly between a minimum and a maximum */
h1 {
  font-size: clamp(1.5rem, 1rem + 2vw, 2.5rem);
}
.page {
  padding: clamp(1rem, 4vw, 3rem);
}

/* Container query: the card reacts to its own container, not the screen */
.card-wrapper {
  container-type: inline-size;
}
@container (min-width: 400px) {
  .card {
    display: flex;
  }
}

/* Images never overflow their column */
img {
  max-width: 100%;
  height: auto;
}
```

```html
<!-- Without this, phones render the page at desktop width and zoom out -->
<meta name="viewport" content="width=device-width, initial-scale=1" />

<!-- The browser picks the smallest image that is sharp enough -->
<img
  src="player-800.jpg"
  srcset="player-400.jpg 400w, player-800.jpg 800w, player-1600.jpg 1600w"
  sizes="(min-width: 768px) 50vw, 100vw"
  width="800"
  height="600"
  alt="Player holding the trophy"
/>
```

When JavaScript really needs to know, for example to render a different component:

```tsx
function useMediaQuery(query: string) {
  return useSyncExternalStore(
    callback => {
      const media = window.matchMedia(query);
      media.addEventListener('change', callback);
      return () => media.removeEventListener('change', callback);
    },
    () => window.matchMedia(query).matches,
    () => false,                                     // value used during server rendering
  );
}

const isDesktop = useMediaQuery('(min-width: 768px)');
```

**Tricky follow-ups**

- **Why mobile-first?** Small-screen CSS is the simplest, so you add complexity for
  larger screens instead of undoing it for smaller ones. Phones also download less.
- **`px`, `rem` or `%`?** `rem` for text and spacing, so they follow the user's font
  size. `%`, `fr` and viewport units for layout. `px` for borders and fine details.
- **Media query vs container query.** Media queries respond to the viewport. Container
  queries respond to the parent, so the same component works in a sidebar and in the
  main column.
- **Why not check `window.innerWidth` in React?** It needs a resize listener, causes
  re-renders, and on a server-rendered page the first render does not know the width, so
  it can mismatch. Prefer CSS.
- **Wide tables on a phone.** Let the table scroll horizontally inside a container, hide
  low-priority columns, or turn rows into stacked cards.
- **`100vh` on mobile** is taller than the visible area when the address bar is showing.
  Use `100dvh`.
- **Hover does not exist on touch screens.** Anything revealed on hover needs another way
  in. Touch targets should be about 44px or more.
- **How do you test it?** DevTools device mode, real phones, 200% zoom, long and
  translated text, and both orientations.

---

### [+1] P5. How do you structure folders in a React project?

**Say this:** "For a small app I keep it flat. As it grows I group by feature instead of
by file type, so everything for one feature, its components, hooks, API calls, types and
tests, lives in one folder and can be changed or deleted together. Shared building blocks
go in a shared folder, and app-wide setup such as the router and providers goes in an app
folder. The rule I keep is that a feature exposes a small public interface and other
features import only from that, not from its internal files."

```text
src/
  app/                  providers, router, store setup
  features/
    players/
      api/              playersApi.ts
      components/       PlayersTable.tsx, PlayerForm.tsx
      hooks/            usePlayers.ts
      types.ts
      index.ts          the feature's public exports
    auth/
      ...
  shared/
    components/         Button, Modal, Table
    hooks/              useDebounce, useMediaQuery
    lib/                apiClient, formatters
  pages/                thin route components that combine features
  main.tsx
```

| | Group by type (`components/`, `hooks/`, `services/`) | Group by feature |
|---|---|---|
| Finding the code for one feature | Spread across many folders | In one folder |
| Small app | Simple and fine | More structure than needed |
| Large app | Folders with hundreds of files | Scales with the number of features |
| Deleting a feature | Hunt through every folder | Delete one folder |
| Team ownership | Unclear | A team owns a folder |

**Tricky follow-ups**

- **Where does code used by two features go?** Start it inside the first feature. When a
  second feature needs it, move it to `shared`. Do not create shared code in advance.
- **How do you stop features importing each other's internals?** A public `index.ts` per
  feature, plus a lint rule that forbids deep imports across features.
- **Do tests go in a separate folder?** Next to the file they test
  (`PlayersTable.test.tsx`), so they move and get deleted together.
- **Index files that re-export everything** can slow builds and hide circular imports.
  Keep them small and only at feature boundaries.
- **Path aliases.** `@/features/players` instead of `../../../features/players`,
  configured in `tsconfig.json` and the bundler.
- **Is there one correct structure?** No. Say what you used, why it suited that team and
  size, and what you would change. Next.js also dictates part of it through its routing
  folders.

---

### [+1] P6. TypeScript vs JavaScript: why use TypeScript?

**Say this:** "TypeScript is JavaScript plus a type system that is checked before the
code runs. It catches a whole class of mistakes at compile time, such as a misspelled
property, a missing argument, or using a value that might be `undefined`. Types also work
as documentation, and they make autocomplete and refactoring reliable. The costs are a
build step, some learning, and more code to write. The types are removed during the
build, so TypeScript checks nothing at runtime: data coming from an API still has to be
validated."

```js
// JavaScript: the typo runs without any error and quietly gives a wrong answer
function totalChips(players) {
  return players.reduce((sum, player) => sum + player.chip, 0);   // typo: should be chips
}
totalChips([{ chips: 500 }, { chips: 700 }]);   // NaN
```

```ts
// TypeScript: the same typo does not compile
type Player = { name: string; chips: number };

function totalChips(players: Player[]): number {
  return players.reduce((sum, player) => sum + player.chip, 0);
  // Error: Property 'chip' does not exist on type 'Player'. Did you mean 'chips'?
}
```

| | JavaScript | TypeScript |
|---|---|---|
| When type errors appear | At runtime, if that line runs | At compile time, in the editor |
| Build step | Not required | Required (types are stripped) |
| Refactoring a large codebase | Risky, relies on tests and search | Safer, the compiler finds every usage |
| Autocomplete and documentation | Limited | Driven by the types |
| Getting started | Faster | Slower at first |
| Runtime checks | None | None. Types do not exist at runtime. |

**Tricky follow-ups**

- **`any` vs `unknown`.** `any` switches type checking off for that value. `unknown`
  accepts anything but forces you to check the type before using it. Prefer `unknown`.
- **`type` vs `interface`.** Both describe object shapes. `interface` can be extended
  and merged, which suits public object types. `type` can also express unions and
  tuples. Pick one convention and stay consistent.
- **Does TypeScript make the app faster or safer at runtime?** No. It improves the
  development process. The output is plain JavaScript.
- **What is `strict` mode?** A group of compiler checks, including `strictNullChecks`,
  which makes `null` and `undefined` explicit. Most of the benefit comes from turning it
  on.
- **Generics.** A way to write code that works for many types and keeps the relationship
  between them, for example `useFetch<T>(url)` returning data of type `T`.
- **Typing React props and state.** `function Card({ title }: { title: string })`,
  `useState<User | null>(null)`, `ChangeEvent<HTMLInputElement>` for events.
- **Migrating an existing JavaScript project.** Enable `allowJs`, rename files one at a
  time, start with shared utilities and API types, and tighten the settings gradually.

More: [TypeScript question bank](../question-bank/02-typescript.md).

---

### [+3] P7. How do you type an API response so the compiler catches a missing field?

Asked as: "How do you type an API response so the compiler catches a missing field?",
"API integration using React + TypeScript".

**Say this:** "There are two separate problems. First, my own code using a field that
is not in the type, or using an optional field as if it were always there. A precise type
with optional fields marked, plus `strict` mode, makes the compiler catch those. Second,
the server sending something different from the type. The compiler cannot see that,
because types are erased at runtime, and writing `as Player[]` only tells it to trust me.
So I treat the response as `unknown` and validate it at the boundary, with a type guard or
a schema library such as Zod, which also gives me the type. The strongest setup generates
the types from the API contract, such as an OpenAPI spec, so when the backend removes a
field my build fails."

```ts
// File: playerApi.ts
export type Player = {
  id: number;
  name: string;
  chips: number;
  email?: string;                                     // optional: not every player has one
};

// 1. Mistakes in your own code are caught by the compiler.
//    Each line below is a real compile error, kept here on purpose with @ts-expect-error.

// @ts-expect-error Property 'chipCount' does not exist on type 'Player'
export const wrongField = (player: Player) => player.chipCount;

// @ts-expect-error 'player.email' is possibly 'undefined'
export const unsafeDomain = (player: Player) => player.email.split('@')[1];

// @ts-expect-error Property 'chips' is missing in this object
export const incomplete: Player = { id: 1, name: 'Anu' };

export const safeDomain = (player: Player) => player.email?.split('@')[1] ?? 'no email';

// 2. What the server really sends is only known at runtime, so check it where it enters the app.
export function isPlayer(value: unknown): value is Player {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'number' &&
    typeof record.name === 'string' &&
    typeof record.chips === 'number' &&
    (record.email === undefined || typeof record.email === 'string')
  );
}

export function parsePlayers(data: unknown): Player[] {
  if (!Array.isArray(data) || !data.every(isPlayer)) {
    throw new Error('The players response does not match the expected shape');
  }
  return data;                                        // narrowed to Player[] by the checks above
}

export async function getPlayers(): Promise<Player[]> {
  const response = await fetch('/api/players');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data: unknown = await response.json();        // unknown forces a check before use
  return parsePlayers(data);
}
```

The same with a schema library, where the type comes from the schema:

```ts
const PlayerSchema = z.object({
  id: z.number(),
  name: z.string(),
  chips: z.number(),
  email: z.string().email().optional(),
});
type Player = z.infer<typeof PlayerSchema>;           // one source of truth for the type and the check

const players = z.array(PlayerSchema).parse(await response.json());   // throws, naming the missing field
```

The version that looks typed but checks nothing:

```ts
async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  return response.json();                             // T is a promise the compiler cannot verify
}
const players = await getJson<Player[]>('/api/players');   // compiles even if the server sends something else
```

**Tricky follow-ups**

- **What does `response.json()` return?** `Promise<any>`, which silently accepts any
  type you assign it to. That is why a wrong type causes no error.
- **Where do you validate?** Once, at the edge where data enters: the API layer. Inside
  the app you then trust the types.
- **What do you do when validation fails?** Report it to error monitoring with the field
  name, and show the error state. Do not render half-valid data.
- **A field may be `null`, not missing.** `email?: string` means the key can be absent.
  `email: string | null` means it is present and may be `null`. Match what the API does.
- **Different response shapes** (success or error): model them as a discriminated union,
  `{ ok: true; data: Player[] } | { ok: false; message: string }`, and narrow on `ok`.
- **Keeping types in sync with the backend.** Generate them from OpenAPI or GraphQL in
  CI. A removed or renamed field then breaks the frontend build instead of production.
- **`noUncheckedIndexedAccess`** makes `players[0]` possibly `undefined`, which catches
  reading from an empty array.

---

### [+1] P8. What does an accessible autocomplete need beyond keyboard support?

**Say this:** "Keyboard support lets someone operate it. Accessibility also means a
screen reader user knows what it is, what state it is in and what is highlighted. So the
input has the combobox role with `aria-expanded` and `aria-controls`, the list is a
listbox with options, and `aria-activedescendant` on the input points to the highlighted
option while focus stays in the input. It needs a real label. Changes that happen without
focus moving, such as 'five results', 'loading' and 'no results', are announced through a
live region. The highlight must not rely on colour alone, and it has to work with zoom
and touch. Then I test it with an actual screen reader."

```tsx
<label htmlFor="player-input">Player</label>
<input
  id="player-input"
  role="combobox"
  aria-autocomplete="list"
  aria-expanded={isOpen}                                  // is the list showing?
  aria-controls="player-listbox"                          // which element is the list
  aria-activedescendant={activeIndex >= 0 ? `player-option-${activeIndex}` : undefined}   // highlighted option
  value={query}
  onChange={handleChange}
  onKeyDown={handleKeyDown}
/>

{isOpen && (
  <ul id="player-listbox" role="listbox" aria-label="Players">
    {options.map((option, index) => (
      <li
        key={option.id}
        id={`player-option-${index}`}
        role="option"
        aria-selected={index === activeIndex}
        onMouseDown={event => event.preventDefault()}     // keep focus in the input when clicking
        onClick={() => select(option)}
      >
        {option.name}
      </li>
    ))}
  </ul>
)}

{/* Announced by screen readers without moving focus */}
<p role="status" aria-live="polite" className="visually-hidden">
  {isLoading ? 'Loading' : isOpen ? `${options.length} results available` : ''}
</p>
```

| Requirement | Why |
|---|---|
| Visible `<label>` linked to the input | Says what the field is for |
| `role="combobox"`, `aria-expanded`, `aria-controls` | Announces the type of control and whether the list is open |
| `role="listbox"` and `role="option"` with `aria-selected` | Lets the list be read as options |
| `aria-activedescendant` | Announces the highlighted option while focus stays in the input |
| Live region for count, loading and empty | Changes happen without focus moving, so they must be announced |
| Highlight not by colour alone, enough contrast | Low-vision and colour-blind users |
| Works at 200% zoom and on touch | Large targets, no hover-only behaviour |
| Escape closes, Tab moves on, focus is never trapped | Predictable focus |

Expected keys: Down and Up move the highlight, Enter selects, Escape closes, Home and End
jump to the first and last option, and Tab leaves the field.

**Tricky follow-ups**

- **Why `aria-activedescendant` instead of moving focus to the option?** The user must
  keep typing. Focus stays in the input, and the attribute tells assistive technology
  which option is active.
- **Do ARIA roles make it accessible by themselves?** No. Roles only describe. You still
  have to implement the keyboard behaviour and the state changes yourself.
- **Announcing on every keystroke is noisy.** Debounce the live region update, and use
  `polite`, not `assertive`.
- **Clicking an option closes the list before the click registers.** The input's blur
  fires first. Prevent default on `mousedown`, as above.
- **Highlighting the matched text** with `<mark>` is fine, but the option's full text
  must still read as one phrase.
- **Is there a simpler option?** For a short fixed list, a native `<select>` or
  `<datalist>` gives accessibility for free. For anything custom, a tested library
  component is safer than writing your own.
- **How do you verify it?** Keyboard only, then a screen reader (NVDA or VoiceOver), then
  an automated checker such as axe. Automated tools find only part of the problems.

A complete tested implementation is in
[the autocomplete exercise](../machine-coding/01-autocomplete/README.md).

---

### [+1] P9. Tell me about yourself, your project, your role, and what you have worked with

Asked as: "Tell me about yourself", "Explain your project, role and responsibilities",
"Explain your project architecture", "Which React components have you primarily worked on
in your projects?", "Which hooks have you used in your projects?", "Which state
management libraries have you worked with?"

These open almost every interview, and the answers decide which questions come next.
Whatever you mention, expect to be asked about it in depth, so mention what you know
well.

**Tell me about yourself (60 to 90 seconds)**

1. **Now.** Your role, years of experience, and main stack, in one sentence.
2. **What you do.** The product and the part you work on, in terms a non-expert follows.
3. **One or two things you are proud of.** Specific, and yours.
4. **Why you are here.** What you want next, and why this role fits.

> "I am a frontend developer with [N] years of experience, mostly in React and
> TypeScript. I work on [product], where I build [area, for example the order entry
> screens]. Recently I [specific contribution], which [result]. I am looking for
> [what you want], and this role interests me because [reason]."

Do not recite your CV, and do not claim years or titles you do not have. Your positioning
notes are in the [root README](../README.md).

**Explain your project, role and responsibilities**

| Part | What to say |
|---|---|
| What it is | The product, who uses it, and what problem it solves |
| Architecture | The main parts, drawn as boxes: frontend, APIs, how they communicate, how it is deployed |
| Frontend structure | How the code is organised, how state and server data are handled, how routing works |
| Your role | What you owned, what you contributed to, and how the team was organised |
| Your responsibilities | Day to day: features, reviews, testing, releases, support |
| A challenge | One real problem and how you solved it (P1 above has the structure) |
| The result | What improved, with a real number if you have one |

Prepare this from [PROJECT-PRIMARY-PLUS.md](../PROJECT-PRIMARY-PLUS.md), and practise
drawing the architecture in under two minutes.

**Which components, hooks and state libraries have you worked with?**

Answer in three parts each time: what you used, where, and one thing you learned.

| Question | A weak answer | A strong answer |
|---|---|---|
| Which components have you built? | "Forms, tables, modals." | "Mostly data-heavy screens: a table with sorting and server-side paging, and a multi-step form. The hardest was [one], because [reason]." |
| Which hooks have you used? | A list of hook names | "`useState` and `useEffect` daily. `useMemo` for [a specific case]. I wrote a custom hook for [purpose]." See [R30](08-react-more.md). |
| Which state libraries? | "Redux." | "Redux Toolkit for [what], and [a query library] for server data. If I started again I would [choice], because [reason]." See [R7](02-react-hooks-state-performance.md). |

**Tricky follow-ups**

- **"What was your part, exactly?"** Say "I" for your work and "we" for the team's. Being
  precise about this is a sign of seniority, not weakness.
- **"Why was it built that way?"** If you did not make the decision, say so, then
  explain the reasoning as you understand it and what you would do today.
- **"What would you improve in your project?"** Have one technical answer ready, with
  the reason it has not been done yet.
- **"Why are you leaving?"** Talk about what you want to move towards, not what you want
  to leave.
- **A technology on your CV that you used only briefly.** Say how much you used it. It is
  better than failing a deep question about it.

More: [behavioural question bank](../question-bank/08-behavioral.md).

---

Next: [More JavaScript questions](06-javascript-more.md)
