# Interview experiences: questions other people were actually asked

176 questions collected from 25 write-ups by frontend developers about their interviews,
sorted into JavaScript, HTML and CSS, React, web and production, coding, project and
system design. Each one has a short spoken answer, a working example where code helps,
and the tricky follow-ups that usually come next.

Revisit this folder the day before every interview.

## How repeats are marked

`[+N]` in front of a question means the same topic showed up **N more times** across the
write-ups. `[+2]` means it was seen three times. No mark means it was seen once. More
repeats means higher priority.

- A topic is counted once per write-up, however many questions that write-up had on it.
- Grouping similar questions into one topic is a judgement call, so treat the numbers as
  a guide to priority, not as exact statistics.
- Two of the write-ups were reworded copies of earlier ones. They are counted, so a few
  marks are one higher than the number of truly independent sources.
- A write-up that is an exact copy of one already filed is not counted a second time.
- A topic that has a concept answer and a coding answer (for example debounce) carries
  the mark on both.

## Start with these: the most repeated topics

| Times seen | Topic | Where |
|---|---|---|
| 12 | Event loop, call stack, microtasks and macrotasks | [J2](01-javascript.md), puzzles in [J22](06-javascript-more.md) |
| 9 | Avoiding and finding unnecessary re-renders | [R25](08-react-more.md), with DevTools in [R44](11-react-effects-forms-and-scenarios.md) |
| 8 | Debounce vs throttle, and writing them | [J7](01-javascript.md), [C5](04-coding-questions.md) |
| 8 | Virtual DOM, reconciliation, diffing and Fiber | [R17](08-react-more.md) |
| 8 | Context API vs Redux (and Zustand) | [R7](02-react-hooks-state-performance.md) |
| 8 | Search box: debounce, cancel, and stop an old response overwriting a new one | [C2](04-coding-questions.md), [A4](03-react-api-and-auth.md) |
| 7 | Promises vs async/await | [J3](01-javascript.md) |
| 6 | The Promise methods: `all`, `allSettled`, `race`, `any` | [J4](01-javascript.md) |
| 6 | `useMemo`, `useCallback` and `React.memo` | [R3, R4](02-react-hooks-state-performance.md) |
| 6 | Fetch an API and show it, with loading, error and empty states | [C3](04-coding-questions.md), [A1, A3](03-react-api-and-auth.md) |
| 6 | Large lists: rendering 10,000 to 100,000 rows | [R11](02-react-hooks-state-performance.md), [C19](10-coding-more.md) |
| 5 | `var`, `let`, `const`, hoisting and the temporal dead zone | [J9](06-javascript-more.md) |
| 5 | Closures | [J5](01-javascript.md) |
| 5 | Accessibility: WCAG and ARIA | [H14](07-html-css-accessibility.md) |
| 5 | SSR vs CSR vs SSG vs ISR | [R16](02-react-hooks-state-performance.md) |
| 5 | API and frontend security: XSS, CSRF, sensitive data | [W2](09-web-apis-and-production.md) |

Seen four times: shallow vs deep copy ([J11](06-javascript-more.md)), output-based
JavaScript questions ([J22](06-javascript-more.md)), `useEffect` and the class lifecycle
([R2](02-react-hooks-state-performance.md)), state vs props and prop drilling
([R6](02-react-hooks-state-performance.md)), measuring performance and Core Web Vitals
([R13](02-react-hooks-state-performance.md),
[D9](system-design/03-architecture-questions.md)), optimistic updates
([C8](04-coding-questions.md)), infinite scrolling ([C4](04-coding-questions.md)), token
refresh when several requests fail ([C7](04-coding-questions.md)), protected routes and
roles ([C9](04-coding-questions.md)), typing API responses
([P7](05-project-typescript-accessibility.md)) and explaining a production issue
([P1](05-project-typescript-accessibility.md)).

## All questions

### JavaScript

[01-javascript.md](01-javascript.md)

| # | Question | Repeats |
|---|---|---|
| J1 | Find a specific object in an array | |
| J2 | Single-threaded but asynchronous: call stack and event loop | +11 |
| J3 | Promises vs async/await | +6 |
| J4 | `Promise.all` vs `Promise.allSettled` | +5 |
| J5 | Closures | +4 |
| J6 | `this` | +2 |
| J7 | Debounce vs throttle | +7 |
| J8 | Why `map()` provides an index | |

[06-javascript-more.md](06-javascript-more.md)

| # | Question | Repeats |
|---|---|---|
| J9 | `var` vs `let` vs `const`, hoisting and the temporal dead zone | +4 |
| J10 | `==` vs `===` | +1 |
| J11 | Shallow copy vs deep copy, `structuredClone` vs JSON | +3 |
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
| J23 | Event delegation, and why it is efficient | |
| J24 | Nullish coalescing (`??`) vs logical OR (`\|\|`) | |
| J25 | `WeakMap` and `WeakSet`, with use cases | |
| J26 | Many chat messages arrive at once: update the DOM without blocking the main thread | |
| J27 | Why JavaScript can freeze the UI, how to debug main-thread blocking, and when to use Web Workers | |

### HTML, CSS and accessibility

[07-html-css-accessibility.md](07-html-css-accessibility.md)

| # | Question | Repeats |
|---|---|---|
| H1 | What is semantic HTML and why does it matter? | |
| H2 | `<script>` vs `<script async>` vs `<script defer>` | |
| H3 | What are `data-*` attributes and when do you use them? | |
| H4 | What is the Shadow DOM, and why is it used? | |
| H5 | `prefetch` vs `preload` | |
| H6 | Inline vs block elements | |
| H7 | The CSS box model and `box-sizing: border-box` | |
| H8 | Flexbox vs Grid | |
| H9 | How CSS specificity works | |
| H10 | `position`: relative, absolute, fixed and sticky | |
| H11 | What is CSS isolation? | |
| H12 | Adaptive vs responsive web pages | |
| H13 | What is Tailwind CSS, and why is it popular? | |
| H14 | Accessibility: WCAG, ARIA, and making a React app accessible | +4 |
| H15 | A CSS animation is janky on mobile devices | |

### React: hooks, state, rendering and performance

[02-react-hooks-state-performance.md](02-react-hooks-state-performance.md)

| # | Question | Repeats |
|---|---|---|
| R1 | `useState` vs `useRef` | +1 |
| R2 | How `useEffect` works, and class lifecycle methods | +3 |
| R3 | What `useCallback` does and when it is useful | +5 |
| R4 | When `useMemo` helps and when it is overhead | +5 |
| R5 | Tracking the previous value of a prop | +1 |
| R6 | Props and prop drilling | +3 |
| R7 | Context API vs Redux | +7 |
| R8 | Why a Context update re-renders every consumer | +1 |
| R9 | Persisting Redux state after a refresh | |
| R10 | Where server data should live | +1 |
| R11 | A list of 10,000 rows lags while typing | +5 |
| R12 | Debounce or `useDeferredValue` | +1 |
| R13 | What to measure to prove a fix worked | +3 |
| R14 | Form validation in React | +1 |
| R15 | How React Hook Form simplifies forms | |
| R16 | How SSR works, SSR vs CSR, Next.js optimisation | +4 |

[08-react-more.md](08-react-more.md)

| # | Question | Repeats |
|---|---|---|
| R17 | Virtual DOM vs real DOM, reconciliation, diffing and Fiber | +7 |
| R18 | How rendering works: phases, batching, concurrent rendering | +2 |
| R19 | Why keys are important in lists | |
| R20 | Custom hooks: what they are, and write one | +2 |
| R21 | Stateful vs stateless components | |
| R22 | How to create and use Context | +1 |
| R23 | Handling complex state logic (`useReducer`) | +1 |
| R24 | Controlled vs uncontrolled components | +1 |
| R25 | Avoiding and finding unnecessary re-renders | +8 |
| R26 | Lazy loading and code splitting | +1 |
| R27 | Optimising images | +1 |
| R28 | Reusable components and avoiding duplication | +2 |
| R29 | New features in React 19 | |
| R30 | Which hooks have you used? | +1 |
| R31 | Output-based React questions | +1 |
| R32 | The value inside an interval callback is always the old one | +1 |
| R33 | Memory climbs every time a modal is opened and closed | +2 |
| R34 | A hydration mismatch that appears only in production | |
| R35 | A streaming response re-renders the chat on every token | |
| R36 | A virtualised list where keyboard focus and screen readers break | |
| R37 | One widget's API fails on a dashboard of four | |

[11-react-effects-forms-and-scenarios.md](11-react-effects-forms-and-scenarios.md)

| # | Question | Repeats |
|---|---|---|
| R38 | `useEffect` vs `useLayoutEffect` | |
| R39 | How React handles circular dependencies in `useEffect` | |
| R40 | `ReactDOM.render()` vs `createRoot()` in React 18 | |
| R41 | A dashboard where chart updates, notifications and data fetches are independent | |
| R42 | Many users add to cart at once: optimistic updates without a stale UI | |
| R43 | State for a multi-step form with validation and conditional fields | +1 |
| R44 | Debugging a performance bottleneck with DevTools: a dashboard that freezes with thousands of components | +1 |
| R45 | React Server Components vs Client Components | |

### React: API integration and authentication

[03-react-api-and-auth.md](03-react-api-and-auth.md)

| # | Question | Repeats |
|---|---|---|
| A1 | How do you fetch data in React? | +4 |
| A2 | Fetch vs Axios, and why a 404 does not reach `catch` | +1 |
| A3 | Loading, error and empty states. No data, timeout, offline | +3 |
| A4 | `anu` then `annu`: stop the old response overwriting the new one | +4 |
| A5 | Request cancellation with `AbortController` | +1 |
| A6 | Preventing unnecessary and duplicate API calls | +2 |
| A7 | Loading several API calls without a waterfall | +2 |
| A8 | Rolling back an optimistic update | +3 |
| A9 | Designing an authentication flow | +2 |
| A10 | Protected routes and unauthenticated users | +1 |
| A11 | Refresh tokens, token expiry, and several requests failing at once | +2 |
| A12 | Role-Based Access Control (RBAC) | +1 |
| A13 | Updating the UI when a role or permission changes | |

### Web APIs, backend concepts and production

[09-web-apis-and-production.md](09-web-apis-and-production.md)

| # | Question | Repeats |
|---|---|---|
| W1 | What is CORS, and why is it needed? | +1 |
| W2 | How do you handle security in APIs? XSS, CSRF and token storage | +4 |
| W3 | How do you handle errors in REST APIs? | |
| W4 | What is API versioning, and why is it important? | |
| W5 | How do you monitor and debug API latency? | |
| W6 | An API returns 1 lakh records and the app becomes slow | +1 |
| W7 | How do you know production is down or throwing errors? | +2 |
| W8 | Push notifications and live notifications | |
| W9 | What is a service worker, and what can it intercept? | |
| W10 | `Cache-Control`: `max-age` vs `s-maxage` vs `no-store`, and caching strategies | +2 |
| W11 | A user clicks Submit twice. Where does the guarantee live? | +1 |
| W12 | A socket drops, every client reconnects and refetches at the same second | |
| W13 | Why are there two `await`s when using `fetch`? | |
| W14 | Can an API return data in chunks? How do you know the response is complete? | |
| W15 | How do you reduce deployment pipeline issues? | +1 |
| W16 | What is a SIT environment, and why is it important? | +1 |
| W17 | Agile: sprint, stand-up, review, retrospective, story points, Definition of Done | |
| W18 | Improving page load time for a global audience | |
| W19 | A component breaks after a library upgrade: managing dependencies | |
| W20 | A critical UI feature is failing during peak traffic: how to mitigate | |
| W21 | A/B testing without affecting current users | |

### Coding questions

[04-coding-questions.md](04-coding-questions.md)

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

[10-coding-more.md](10-coding-more.md), which also has a section on how to practise machine
coding in two days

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

### Project, TypeScript and behavioural

[05-project-typescript-accessibility.md](05-project-typescript-accessibility.md)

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

### System design

These are in their own folder: [system-design](system-design/README.md).

[How to answer, and a worked news feed](system-design/01-how-to-answer-and-news-feed.md)

| # | Question | Repeats |
|---|---|---|
| D1 | How to answer a frontend system design question | |
| D2 | Design a news feed like Twitter's | |

[Design problems](system-design/02-design-problems.md)

| # | Question | Repeats |
|---|---|---|
| D3 | Design a frontend that handles real-time updates efficiently, such as a stock market dashboard | +1 |
| D4 | Keep state consistent across multiple browser tabs or devices | |

[Architecture questions](system-design/03-architecture-questions.md)

| # | Question | Repeats |
|---|---|---|
| D5 | Architecting a large-scale frontend application, and structuring the codebase | +2 |
| D6 | Micro-frontends, Module Federation, and monolith vs micro-frontend trade-offs | +2 |
| D7 | Building a design system used by several teams | +1 |
| D8 | Managing state in a large application | +2 |
| D9 | Performance at scale and Core Web Vitals | +3 |
| D10 | Caching strategies on the frontend | +1 |
| D11 | Error monitoring and observability | +1 |
| D12 | Frontend security and sensitive data | +3 |
| D13 | Accessibility at scale | +1 |
| D14 | A CI/CD pipeline for frontend applications | |
| D15 | Testing strategy: unit, integration and end-to-end | |
| D16 | API integration and working with backend teams | |
| D17 | Cross-browser compatibility | +1 |
| D18 | SSR, SSG and Next.js | +1 |
| D19 | A complex system you built, and what makes a developer senior | |

[More design problems](system-design/04-more-design-problems.md)

| # | Question | Repeats |
|---|---|---|
| D20 | Design a real-time collaborative text editor, like Google Docs | |
| D21 | Design a rate limiter for API calls in a single-page app | |
| D22 | Design a pagination system for infinite scrolling | +1 |
| D23 | Design a client-side state management system like Redux Toolkit | |
| D24 | Design an authentication flow with social login (OAuth, JWT) | |
| D25 | Design a real-time leaderboard for a gaming platform with millions of players | |
| D26 | Plan the migration of a legacy frontend codebase to a modern framework | |
| D27 | Design an e-commerce frontend for 1M+ users: scalability, routing, authentication, caching, performance | |

Some topics appear on two pages on purpose: the concept answer is on a JavaScript or
React page, and the complete build is on a coding page. They link to each other.

## Scenario questions

One write-up listed ten questions that "test whether you have debugged something after it
reached production". Where each is answered:

| Scenario | Where |
|---|---|
| An optimistic update is on screen and the server rejects it | [C8](04-coding-questions.md) |
| A hydration mismatch shows up only in production | [R34](08-react-more.md) |
| Memory climbs every time a modal is opened and closed | [R33](08-react-more.md) |
| The value inside an interval callback is always the old one | [R32](08-react-more.md) |
| A socket drops and every client reconnects and refetches together | [W12](09-web-apis-and-production.md) |
| A token refresh starts while six requests are in flight | [C7](04-coding-questions.md) |
| A streaming response re-renders the chat on every token | [R35](08-react-more.md) |
| A user clicks Submit twice | [W11](09-web-apis-and-production.md), [C14](10-coding-more.md) |
| One widget's API fails on a dashboard of four | [R37](08-react-more.md) |
| A virtualised list breaks keyboard focus and screen readers | [R36](08-react-more.md) |

Scenario questions from later write-ups:

| Scenario | Where |
|---|---|
| Many chat messages arrive at once and the DOM must not block | [J26](06-javascript-more.md) |
| Chart updates, notifications and data fetches must be independent | [R41](11-react-effects-forms-and-scenarios.md) |
| Many users add to the cart at the same time | [R42](11-react-effects-forms-and-scenarios.md) |
| A multi-step form with validation and conditional fields | [R43](11-react-effects-forms-and-scenarios.md) |
| A data table with 10,000 rows, sorting and filtering | [C19](10-coding-more.md) |
| The API is fast, but the UI freezes while processing the data | [J27](06-javascript-more.md) |
| A dashboard freezes while rendering thousands of components | [R44](11-react-effects-forms-and-scenarios.md) |
| Memory grows after every page navigation | [R33](08-react-more.md) |
| A critical feature fails during peak traffic | [W20](09-web-apis-and-production.md) |
| A component breaks after a library upgrade | [W19](09-web-apis-and-production.md) |
| A CSS animation is janky on mobile | [H15](07-html-css-accessibility.md) |
| Intermittent UI glitches in some browsers | [D17](system-design/03-architecture-questions.md) |

## From your own interview

These were asked in your own round and are covered in the notes:

| Question | Where |
|---|---|
| Compare by value vs by reference, and how `==` and `===` compare | [JavaScript basics, sections 3 and 4](../notes/00-javascript-basics-from-scratch.md), [J10](06-javascript-more.md) |
| Write a function that says two objects with the same content are equal (`deepEqual`) | [Polyfills and utilities](../notes/11-polyfills-and-utilities.md) |
| What happens when you enter a URL in the browser | [How the web works](../notes/01-how-the-web-works.md) and [Inside the browser](../notes/02-browser-internals-and-rendering.md) |

## How to run the examples

- **`js` blocks:** paste into the browser console, or save as a file and run with `node`
  (version 18 or newer). They need no network.
- **Blocks starting with `// File:`:** complete React + TypeScript files with a default
  export. Paste one into `src/App.tsx` of a `react-ts` sandbox (StackBlitz or
  CodeSandbox), or the local Vite playground described in the
  [root README](../README.md). They use fake APIs with delays, except the two that call
  the public `jsonplaceholder.typicode.com` API ([C3](04-coding-questions.md) and
  [A1](03-react-api-and-auth.md)). [C9](04-coding-questions.md) also needs
  `react-router-dom` version 6.
- **`javascript` blocks:** fragments that need a browser page, a service worker or a
  build tool around them. They do not run alone.
- **`html` blocks starting with `<!-- File:`:** complete pages
  ([J23](06-javascript-more.md), [J26](06-javascript-more.md) and
  [J27](06-javascript-more.md)). Save one as an `.html` file and open it in a browser.
- **Other `html` and `css` blocks:** paste into an `.html` file and open it in a browser.
- **Other blocks** are short fragments that show one idea.

## How the examples were checked (18 and 19 December 2026)

- Every `js` block was run in Node 24 and its output compared with the comments.
- Every `// File:` block (41 files) was type-checked with TypeScript 5.8 in strict mode.
  They were exercised with 61 automated checks against React 18.2 in a simulated browser
  (jsdom). The checks cover the behaviours described, such as the `anu`/`annu` race, the
  single token refresh for concurrent 401s, the leaking modal, the stale interval value,
  the accessible virtual list, and the sortable data table.
- The three complete HTML pages were loaded in the same simulated browser and clicked
  through. That browser has no Web Workers, so for the worker page a stand-in ran the
  worker's code on the same thread. Real background threading was not tested.
- Fragments were checked for syntax only.
- Not run: snippets that use Axios, Redux Toolkit, `redux-persist`, Zustand, TanStack
  Query, SWR, React Hook Form, Zod, Next.js (including Server Components), Tailwind, the
  React 19 APIs and webpack Module Federation, because those are not installed here.
  They are written from memory and their documentation, so check them against the
  version you use.
- Not run: the other `html` and `css` blocks and the `javascript` blocks. Service worker,
  push notification and layout examples need a real browser.
- Not checked: behaviour in a real browser, over a real network, or with a screen
  reader.
- The system design pages are structures for a discussion, not tested designs.

## The day before an interview

1. Say the "most repeated" answers aloud, without looking, in under a minute each.
2. Do three output puzzles from [J22](06-javascript-more.md) and one from
   [R31](08-react-more.md), explaining the order aloud.
3. Rebuild [C2](04-coding-questions.md) (search box) and [C17](10-coding-more.md) (typed
   API hook) from an empty file with a timer.
4. Read only the **Tricky follow-ups** on the pages for the role you are interviewing
   for.
5. Rehearse your introduction and project explanation with
   [P9](05-project-typescript-accessibility.md), and your production-issue story with
   [P1](05-project-typescript-accessibility.md).
6. For an experienced or senior role, walk through
   [the news feed design](system-design/01-how-to-answer-and-news-feed.md) aloud.
7. Skim the rest of the kit: [final revision guide](../FINAL-REVISION.md).
