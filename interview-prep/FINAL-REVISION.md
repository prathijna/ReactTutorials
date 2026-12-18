# React Frontend Interview: Final Revision Guide

**Audience:** an actual 3-year React developer preparing for mid-level responsibilities, including roles advertised for 5 years. **Target:** ₹20 LPA, without a salary or selection guarantee. **Reviewed:** September 2026.

Use this as your revision index and interview-day notes. The linked question-bank chapters provide depth; timed practice supplies evidence. No finite document covers every interviewer. Check the job description before every round. Questions below are commonly tested themes, not a statistically verified “most asked” list.

## 1. Is the kit sufficient?

**For coverage: a strong base after review. For getting an offer: only if you can demonstrate the skills without reading the answers.** The previous kit had useful breadth, but technical inaccuracies, overly ambitious exercises and missing objective practice gates. Those have been revised.

| What matters | What you must demonstrate |
|---|---|
| JavaScript fundamentals | Predict execution, explain why, and write correct asynchronous code |
| React competence | Model state, avoid unnecessary effects, handle async races and render accessible UI |
| Mid-level depth | Explain trade-offs, test critical behavior, diagnose problems and own a feature |
| Coding under time | Deliver a working core rather than describe an impressive unfinished system |
| Project credibility | Discuss your actual decisions, code boundaries, bugs and evidence |
| Compensation | Interview performance plus company band, role scope, location, competing offers and negotiation |

**Experience:** say 3 years. You can apply when a five-year requirement is flexible, but some employers have a hard eligibility filter. Ask the recruiter whether equivalent scope qualifies. Never alter dates or turn a team's work into your personal claim.

**₹20 LPA:** clarify fixed gross pay versus CTC, variable percentage and payout rules, employer PF/gratuity, joining/retention bonuses and clawbacks, equity vesting/liquidity, probation and notice period. A ₹20 LPA CTC offer need not mean ₹20 lakh annual fixed cash. This kit does not contain verified current salary-band research.

### Priority map

- **P0 — do not skip:** JS scope/closures/async; React state/effects/keys; HTML/CSS; TypeScript basics; requests/errors; accessible forms; testing; two honest project stories; one timed build.
- **P1 — mid-level differentiators:** Redux/selectors; cache/optimistic updates; performance profiling; security; frontend system design; DSA patterns; CI/debugging; concurrent edits.
- **P2 — role-dependent:** Next.js/RSC depth, micro-frontends, design systems, advanced TS recursion, CRDT/OT, service workers. Do not spend your last week on these while P0 is weak.

For every answer use **definition → short example → trade-off → real application**. For every coding problem use **clarify → examples → approach → code → edge tests → complexity**.

---

## 2. JavaScript from basics [P0]

Detailed notes: [JavaScript](question-bank/01-javascript.md), [output drills](drills/output-prediction.md).

**1. What are JavaScript's value types?** Seven primitives: string, number, bigint, boolean, undefined, symbol and null; everything else is an object category, including arrays and functions. `typeof null` is historically `'object'`; use `Array.isArray` for arrays. Assignment copies a value; for objects that value is a reference. JS is not “pass-by-reference”: reassigning a parameter doesn't reassign the caller's variable.

**2. `var`, `let`, `const`, scope and hoisting?** `var` is function-scoped and initialized to undefined during declaration setup. `let`/`const` are block-scoped and unavailable before initialization (TDZ); even `typeof` can throw in the TDZ. `const` prevents rebinding, not mutation of an object. Function declarations differ from function expressions. Follow-up: explain `var` versus `let` inside a timer loop.

**3. What is a closure?** A function retains access to its lexical environment after the outer call returns. It references bindings, not a frozen snapshot. Useful for private state, function factories and callbacks. Each React render creates new bindings; a callback from an old render may therefore read old props/state. Retained listeners or timers can keep objects reachable.

**4. How is `this` chosen?** For ordinary functions, by invocation: constructor call, explicit binding, method receiver, or default call. Strict default `this` is undefined. Arrows capture lexical `this`, cannot be rebound and are not constructors. Extracting `const f = obj.method` loses the receiver. Follow-up: bind arguments, preserve the receiver, and explain `new` with a bound constructor.

**5. `==`, `===`, `Object.is`?** `==` permits coercion; `===` doesn't. `NaN === NaN` is false; `Object.is(NaN, NaN)` is true. `Object.is` distinguishes signed zero; `===` doesn't. Objects compare by identity. Use `===` by default. `x == null` intentionally matches both null and undefined. Do not claim two identical-looking objects are equal by value.

**6. `||` versus `??` and `?.`?** `||` falls back for all falsy values; `??` only for null/undefined. Preserve valid 0, false and empty strings with `??`. Optional chaining guards a nullish segment, not arbitrary invalid types or all runtime exceptions. Example: zero allocation is not a missing allocation.

**7. Shallow copy, deep copy and immutability?** Spread copies the top level; nested references remain shared. Update every changed ancestor or use Immer. `structuredClone` supports many built-ins and cycles but not functions or DOM nodes. JSON round-tripping loses or rejects several values. Specify supported input types before implementing clone/equality. Immutable updates enable reliable identity-based change detection.

**8. `map`, `filter`, `reduce`, `forEach`, `find`, `some`, `every`?** Know their return values, early-exit behavior and empty-array cases. `reduce` without an initial accumulator must find the first present element and throws if none exists. Sparse arrays are not arrays filled with undefined. `forEach` returns undefined and does not await async callbacks. Prefer a straightforward loop over a clever unreadable reduction.

**9. Sorting and mutation?** Default `sort` orders by string representation and mutates the array; numeric ascending uses `(a, b) => a - b`. Use `toSorted` where supported or copy first. A valid comparator must be consistent; handle nulls, strings and tie-breakers explicitly. Never mutate Redux state with `sort` outside an Immer reducer.

**10. Prototype versus class?** Property lookup checks own properties and then the prototype chain. `class` uses prototype-based behavior with additional semantics; it is not classical inheritance replacing prototypes. Distinguish an instance's prototype from a constructor's `.prototype` property. Use own-property checks when inherited keys should not count.

**11. Event loop and output order?** Synchronous work completes first; at a microtask checkpoint promise/await continuations and queued microtasks drain, including newly queued ones. Timer callbacks run in subsequent tasks. Rendering opportunities are browser-dependent, not guaranteed after each timer. Long synchronous work blocks both timers and UI; endlessly adding microtasks can starve rendering. Node has additional scheduling rules.

**12. What does `async`/`await` actually do?** An async function returns a promise. Its body runs synchronously until suspension; `await` resumes asynchronously, even for an ordinary value. It does not create a background thread. Start independent requests together; await sequentially when one depends on the other. CPU work still needs chunking or a worker.

**13. Promise combinators and empty input?** `all`: ordered fulfillment values, first rejection; empty resolves `[]`. `allSettled`: ordered outcome records; empty resolves `[]`. `race`: adopts the first settlement; empty stays pending. `any`: first fulfillment; all rejected (including empty input) yields `AggregateError`. None automatically cancels other operations. “Fail fast” describes the aggregate, not cancellation.

**14. Promise error propagation?** Throwing in `.then` rejects the next promise; returning a normal value from `.catch` recovers the chain. `try/catch` catches an awaited rejection but not unrelated future timer exceptions. Always return/await async work when a caller needs its result. `fetch` rejects for network/abort failures, not simply because HTTP status is 404 or 500; inspect `response.ok`.

**15. Debounce versus throttle?** Debounce waits for quiet time, useful for searches. Throttle limits invocation rate, useful for high-frequency sampling. Define leading/trailing behavior, latest arguments and receiver, cancel/flush expectations, and cleanup. Debouncing doesn't prevent out-of-order responses; handle cancellation and request identity separately.

**16. Cancellation and races?** Use an `AbortController` to abort unnecessary fetches; also ensure only the current request commits state. Abort is not a universal rollback: the server may already have processed a mutation and a custom async source may ignore cancellation. In autocomplete invalidate old results immediately when raw input changes, not only after the next debounce expires.

**17. ESM, CommonJS and tree shaking?** ESM provides statically analyzable imports/exports with live bindings. CommonJS loads through `require` and exposes `module.exports`; an exported object is not automatically deep-copied. Tree shaking depends on bundler analysis and side-effect declarations. Do not mark modules with required initialization effects as side-effect-free.

**18. Memory leaks and event delegation?** Look for retained listeners, intervals, subscriptions, detached DOM nodes and unbounded caches. A closure alone isn't inherently a leak. Delegate events through an ancestor, inspect `target`/`closest`, and distinguish target from currentTarget. Capture travels down; bubbling travels up. `preventDefault` cancels a cancelable default action; `stopPropagation` stops propagation, not other same-target listeners.

---

## 3. React fundamentals and practical depth [P0/P1]

Detailed notes: [React](question-bank/03-react.md).

**19. State versus props, and what belongs in state?** Props are inputs; state is component-owned memory. Keep the smallest representation needed. Derive filtered lists, full names and totals rather than synchronizing duplicates in effects. Put shared state at the nearest common owner, not automatically in Redux. Use a reducer for coordinated transitions, not simply because there are many fields.

**20. What happens after a state update?** React schedules rendering, calls components to compute output, then commits needed DOM changes. A render can run without a DOM change and can be discarded. Keep render pure. Commit work is synchronous; concurrent rendering does not mean multiple JS component renders run on separate CPU threads.

**21. Why stable keys?** React uses type, position and sibling keys to preserve identity. Index keys can move input state/focus to the wrong item after deletion/reordering; random keys force remounts. Use stable data IDs. A changed key deliberately resets a component subtree. `key` is not an ordinary prop passed to the child.

**22. Why do three `setCount(count + 1)` calls increment once?** All read the same render's count and enqueue replacements with the same next value. Three functional updates compose against pending state and increment three times. Updaters must be pure. State is a snapshot; setting it doesn't change the existing local variable.

**23. Automatic batching?** React 18's modern `createRoot` batches updates from more sources, including promises and timers. Do not assume every update in an application becomes one commit or that legacy roots behave identically. `flushSync` is an exceptional integration tool, not a routine performance improvement.

**24. What is `useEffect` for?** Synchronizing a committed UI with an external system: subscriptions, timers, non-React widgets or appropriate fetching. Include reactive dependencies. Cleanup runs before a replaced setup and on unmount. Derivations belong in render; a user-triggered save belongs in its event handler. An empty dependency array does not mean “exactly once under all conditions.”

**25. `useEffect` versus `useLayoutEffect`?** Layout effects run after DOM mutations and before repaint, useful for layout measurement before the user sees an incorrect position. Passive effects generally don't block paint, but “always after paint” is false, particularly around interactions. Prefer effects unless pre-paint work is necessary. Heavy layout effects hurt responsiveness.

**26. Stale closures?** A timer using `setCount(count + 1)` from the first render repeatedly sets the same value. Use a functional updater when deriving the next state; otherwise include dependencies or design a deliberate latest-value mechanism. Do not suppress the hooks linter as the fix. Explain what should cause re-subscription versus what a callback merely needs to read.

**27. StrictMode?** Development-only checks replay selected work to surface impure rendering and missing setup/cleanup symmetry. Production is not deliberately double-rendered by StrictMode. The exact checks depend on React version and placement. Avoid “run only once” refs that hide broken cleanup.

**28. Ref versus state?** A ref persists between renders without scheduling a render when updated. Use it for DOM references and imperative bookkeeping, not visible UI state. Avoid reading/writing refs during render except documented initialization patterns. React 18 commonly uses `forwardRef`; React 19 permits ref as a prop in function components. State which version you mean.

**29. `memo`, `useMemo`, `useCallback`?** `memo` may skip a parent-driven re-render when props compare equal; own state and consumed context still matter. `useMemo` caches a calculation; `useCallback` caches a function identity. They are performance tools, not correctness guarantees. Measure first; unstable objects/functions only matter where identity affects a consumer. React Compiler can reduce manual memoization when enabled, not merely because React is installed.

**30. Why does Context re-render consumers?** Changing provider value identity notifies consumers of that context; `memo` doesn't block a new consumed context value. Split unrelated contexts, stabilize provider values when useful, colocate state or use selector-based stores. Context carries a value; state hooks/reducers manage state. Don't place every rapidly changing grid cell in one global context value.

**31. Controlled versus uncontrolled inputs?** Controlled values come from React state and are updated through events. Uncontrolled inputs keep their value in the DOM and can be read through refs/form submission. Don't switch accidentally from undefined to a controlled string. Labels, validation messages and submission state matter as much as the state model. Use stable keys so inputs don't lose focus.

**32. Error boundaries?** They catch rendering/lifecycle errors in descendant client components and display a fallback. They do not catch ordinary event-handler errors or arbitrary async callbacks; handle those where work happens. Boundaries themselves can fail. Place boundaries around meaningful recovery units; provide retry/navigation and redacted diagnostics.

**33. Portals?** A portal changes DOM placement but keeps React context and React event propagation. Useful for dialogs escaping clipping/stacking containers. It doesn't implement focus trapping, Escape, scroll locking or return-focus automatically. Native `dialog` or a tested accessible library is often preferable to hand-building modal behavior.

**34. `useTransition`, `useDeferredValue`, Suspense?** Transitions mark eligible updates as non-urgent; deferred values allow a lagging render of a value. Neither is a fixed-delay debounce, network cancellation or a worker for arbitrary synchronous work. Keep controlled input updates urgent. Suspense works with lazy code and supported data sources, not every fetch started in an effect. Use an error boundary for failures.

**35. Render a large grid efficiently?** Measure render time, scrolling and interaction first. Use virtualization, stable IDs, suitable pagination, narrow subscriptions and stable grid configuration. Distinguish expensive value formatting from render counts. Keep external grid state and React/store state synchronized through a documented integration contract. `useMemo` alone will not fix thousands of mounted rows.

**36. Routing and persistence?** Understand path versus hash routing, nested layouts, protected routes, loading/error screens and refresh/deep-link behavior. A browser-history app needs correct server fallback. URL state suits shareable filters; component state suits local interactions; persistent storage suits validated preferences. A client route guard is UX, not backend authorization.

---

## 4. TypeScript [P0/P1]

Detailed notes: [TypeScript](question-bank/02-typescript.md).

**37. `any`, `unknown`, `never`?** `any` opts out of checking; `unknown` requires narrowing; `never` means no possible value and supports exhaustive checking. Use unknown at unvalidated boundaries. A cast does not validate runtime data. “It compiles” is not evidence an API response is safe.

**38. `type` versus `interface`?** Both describe object shapes; interfaces support declaration merging. Type aliases also name unions, tuples and conditional types. Prefer consistency and appropriate expressiveness; avoid blanket performance folklore. An intersection of incompatible properties can become impossible rather than overriding a property.

**39. Generics versus unions?** A generic expresses relationships between input/output types, for example `getProperty<T, K extends keyof T>(obj: T, key: K): T[K]`. A union describes alternatives that need narrowing. Avoid a generic that is unrelated to any input and only disguises a cast.

**40. Essential utilities?** Know `Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record`, `ReturnType`, `Parameters`, `Awaited`, `NonNullable`, `Exclude`, `Extract`. `Partial` and `Readonly` are shallow. `as const` preserves literals/read-only structure in types; it isn't a runtime deep freeze. `satisfies` checks compatibility without simply replacing the inferred type with the target annotation.

**41. Discriminated unions?** Represent states as variants keyed by a literal status so narrowing exposes valid fields. An ordinary object with separate `status`, `data?`, `error?` still allows contradictory states. Check exhaustiveness with `never`. An `is` predicate is only sound if its implementation checks all fields it promises; use schema validation for untrusted data.

**42. React typing?** Type props and events, use `ReactNode` for renderable children, derive intrinsic props with `ComponentPropsWithoutRef`, type nullable DOM refs and infer store types from the store. Prefer precise state unions to assertion-heavy code. Know `strictNullChecks` and `noUncheckedIndexedAccess`; don't silence undefined paths with `!` unless the invariant is real.

---

## 5. State, APIs and failure handling [P0/P1]

Detailed notes: [State and data](question-bank/04-state-and-data.md).

**43. Where should state live?** Start local. Lift only shared state. Use the URL for navigable state; a server-state cache for remote data; a global store for shared client workflows. Choose using update frequency, consumers, lifecycle and debugging needs—not library popularity.

**44. Redux flow and RTK?** UI dispatches an action; middleware can intercept/run effects; reducers compute next state; subscribers select data. `createSlice` generates reducers/actions and uses Immer drafts. Reducers must remain pure; put network requests in effects/middleware. Don't mutate selected objects outside reducers. Never both mutate a draft and return a conflicting replacement.

**45. Thunks, listener middleware, RTK Query?** Thunks suit imperative async workflows; listener middleware responds to actions/state changes and coordinates cancellable effects; RTK Query supplies fetching and caching. Know cancellation and error policy, not just API names. Prefer built-in query tooling to manually recreating caching in slices when suitable.

**46. Selectors and normalization?** `useSelector` normally compares the selected result by reference equality. An inline selector returning a primitive isn't automatically a re-render bug; returning a new array/object each time may be. Memoize expensive derived results or use appropriate equality. Normalize relational data for consistent entity identity; immutable whole-object copies can still cost O(n), so don't promise every normalized update is O(1).

**47. Cache key, freshness and eviction?** A query key must include all inputs affecting the response, including relevant user/tenant scope; clear private data on logout/scope changes. Freshness determines revalidation policy; retention determines how long inactive entries remain. TanStack Query uses `staleTime` and `gcTime`; RTK Query has different controls such as `keepUnusedDataFor` and refetch policies. Don't mix the two APIs in an answer.

**48. Optimistic update and rollback?** Capture or patch the affected cached data, reflect the change, then reconcile success or failure. Overlapping mutations make naive snapshot rollback unsafe—it can overwrite a newer change. Serialize, version or invalidate/refetch as appropriate. Use pessimistic confirmation for high-risk actions where false success would mislead users.

**49. HTTP and resilient requests?** Know GET/POST/PUT/PATCH/DELETE intent and 200/201/204, 400/401/403/404/409/422/429/500/503. Retry only appropriate transient failures, with bounds, backoff/jitter and `Retry-After` where applicable. Unsafe retries can duplicate mutations; use idempotency keys when supported. Handle timeout, abort, empty body, malformed data and token refresh without endless loops.

**50. Two users edit the same record?** Maintain a server version/ETag, submit expected version (`If-Match` if supported), and handle conflicts rather than silently overwriting. Separate server snapshot, local draft and pending mutation. Client validation is convenience; server validation and authorization are mandatory. An aborted request doesn't guarantee an edit wasn't saved.

---

## 6. HTML, CSS, browser and accessibility [P0]

Detailed notes: [Web fundamentals](question-bank/05-web-perf-security-a11y.md).

**51. Semantic HTML?** Use buttons for actions, anchors for navigation, headings for structure, labels for controls and proper tables for tabular information. Set a button's type in a form when it must not submit. Native semantics provide behavior that `div onClick` doesn't. Know required fields, disabled versus readonly, submission and accessible validation.

**52. Box model, layout and responsiveness?** Explain content/padding/border/margin and why `border-box` makes declared dimensions include padding/border. Flex handles one-dimensional distribution; Grid handles rows/columns. Know shrinking, wrapping, `min-width: 0`, `gap`, percentages, rem/em and viewport units. Test narrow widths, long content, zoom and overflow—not only a desktop screenshot.

**53. Cascade and specificity?** Origin, importance, cascade layers and other cascade rules are considered before selector specificity. Specificity is compared as a tuple, not arbitrary decimal weights that carry over. Source order breaks appropriate ties. Understand inheritance and `:where`'s zero specificity. Avoid solving every CSS conflict with `!important`.

**54. Positioning, sticky and z-index?** Relative participates in layout; absolute uses its containing block; fixed is often viewport-relative but transformed ancestors can change that. Sticky needs an inset and room within its relevant scroll container. Overflow can change which ancestor scrolls; it's not simply “sticky never works with overflow.” z-index competes within stacking contexts, not globally.

**55. Browser rendering?** Parsing builds DOM/CSSOM, followed by style calculation, layout, paint and compositing as needed. Interleaving geometry writes and forced geometry reads can cause layout thrashing. Batch reads/writes; rAF schedules before a rendering opportunity but is not a worker. Transform/opacity are often compositor-friendly, not universally free.

**56. Keyboard and screen-reader checklist?** Logical tab order, visible focus, meaningful names, correct roles/states, keyboard activation, status announcements and focus recovery. A modal needs an accessible title, focus containment, background isolation and trigger-focus restoration. An autocomplete needs the combobox/listbox relationship, valid active descendant, arrows/Enter/Escape and normal Tab behavior. Roles alone do not implement interaction.

**57. Accessibility verification?** Test keyboard-only, zoom, contrast, reduced motion and at least one screen reader. Automated axe checks catch only part of the problem. Aim at the product's required WCAG level; know 2.2 AA additions such as focus not obscured and minimum target size where applicable. Announce asynchronous errors without stealing focus unnecessarily.

---

## 7. Performance and security [P1]

**58. How do you investigate “the page is slow”?** Clarify initial load, input delay, scrolling, request latency or memory growth. Reproduce with realistic data/network/CPU, establish a baseline, use the right profiler, change one likely cause and compare. React Profiler diagnoses React work; browser Performance traces reveal JS/layout/paint/network. Don't optimize by intuition alone.

**59. Core Web Vitals?** Good thresholds at the 75th percentile are LCP ≤ 2.5 seconds, INP ≤ 200 ms and CLS ≤ 0.1. LCP: resource/server/render timing. INP: input delay, processing and presentation delay. CLS: unexpected layout movement. Distinguish real-user field data from controlled lab runs. Lighthouse alone doesn't establish actual user INP.

**60. Reduce load cost?** Inspect bundles, remove unused/duplicate dependencies, route-split, defer non-critical work, compress and cache hashed assets, optimize image dimensions/format and prioritize the actual LCP resource. Don't lazy-load the hero image blindly. Workers help substantial CPU work but bring serialization/coordination costs. Measure network and execution, not just downloaded bytes.

**61. XSS, CSRF and CORS?** XSS runs attacker-controlled code in your origin; escape output, avoid dangerous sinks, sanitize permitted HTML and apply CSP. CSRF abuses automatically attached credentials; use appropriate cookie/token/origin protections. CORS governs browser cross-origin response access, not server authorization and not all request transmission. These threats are related but not interchangeable.

**62. Tokens, permissions and micro-frontend messaging?** HttpOnly reduces token reading by JS, not all actions possible under XSS; Secure and SameSite serve different purposes. Local storage is JS-readable. Choose an auth design with backend support. Hiding a button never authorizes an API. For `postMessage`, validate origin, source and payload and use a specific target origin; never trust all messages because they reached your frame.

**63. Cache and dependency safety?** Don't store session secrets in public bundles or log tokens/customer data. Private responses require appropriate cache policy. Review dependency provenance, lockfile changes and update risk; audit tools are signals, not proof of safety. Include security and failure behavior in code review, not just formatting.

---

## 8. Testing, debugging and delivery [P0/P1]

Detailed notes: [Testing](question-bank/06-testing.md).

**64. Unit, component/integration and E2E?** Unit-test pure logic and edge cases, integration-test user-visible behavior and real component/store wiring, and keep critical journeys E2E-covered. Choose boundaries based on risk and feedback speed. Coverage is executed code, not proof of correct assertions. Avoid huge snapshots that everyone blindly approves.

**65. React Testing Library essentials?** Prefer accessible role/name queries. `getBy` expects presence now, `queryBy` helps absence, `findBy` waits for appearance. Use awaited `userEvent` for realistic interaction; `waitFor` retries assertions, not arbitrary side effects. Fake timers make debounce tests deterministic. Use `act` where necessary to flush updates, not to hide incorrect asynchronous behavior.

**66. Network and race-condition tests?** Mock at a network boundary with MSW when useful. Test loading, success, empty, failure, retry, invalid response, cancellation and old-response-after-new-response. Render a real Redux store per test rather than mock every selector. Never rely solely on a “state update after unmount” console warning; modern React may not emit it.

**67. E2E reliability?** Use web-first assertions and stable semantic locators; isolate data and sessions; avoid fixed sleeps. Mock unreliable third parties appropriately, collect traces on failure and reproduce rather than endlessly retrying. Auto-waiting doesn't remove the need for a deterministic application and test setup.

**68. Debug a production-only failure?** Bound affected users/builds/routes, compare configuration and feature flags, inspect redacted telemetry and source maps, reproduce safely, form/test hypotheses and mitigate via rollback/flag if necessary. Verify the fix and add a regression test. Don't expose customer data or investigate by repeatedly submitting real business operations.

**69. Build and CI knowledge?** Explain development server versus production bundle, transpilation versus type checking, env injection, source maps, cache busting and deployment rollback. Vite/webpack are build tools; Jest/Vitest are test runners, so one doesn't prove the other is used. CI should run appropriate types/lint/tests/build plus targeted E2E/security checks. Secrets in frontend env variables remain public once bundled.

**70. Git and code review?** Know merge versus rebase, conflict resolution, revert versus reset, cherry-pick and how to inspect a diff. Avoid rewriting shared history casually. Review correctness, state/data contracts, a11y, failure paths, tests and maintainability before cosmetic nits. Be ready to explain a real review that changed your approach.

---

## 9. Other technical rounds: coding and DSA

Use [drills](drills/run-drills.md) and [machine-coding briefs](machine-coding/README.md). Clarify inputs before implementing a so-called polyfill: full native semantics are much broader than most interviews require.

### Essential coding set

| Problem | Key idea | Edge cases to narrate |
|---|---|---|
| Debounce / throttle | Timer lifecycle; latest args/receiver | Leading/trailing, cancel, rapid repeated calls |
| Array flatten | Recursion/stack, depth budget | Empty input, depth 0/Infinity, holes, deep nesting |
| Promise.all-like | Index slots + remaining count | Ordered output, values/thenables, empty input, first rejection |
| Concurrency pool | Bounded workers, shared next index | Invalid limit, sync throw, rejection, order, cancellation contract |
| Retry | Bounded attempts + backoff | Unsafe writes, 4xx vs transient errors, cancellation |
| Memoize / curry / compose | Cache key or argument accumulation | Receiver, zero/falsy cached values, arity assumptions |
| Event emitter | Map of event to listeners | Unsubscribe, once before reentrant emit, listener mutation |
| LRU cache | Ordered map or map + linked list | Updating existing key, capacity, eviction order |
| Deep clone/equality | Explicit type contract, cycle tracking | Arrays vs objects, Dates, identity sharing, unsupported types |
| Group / deduplicate records | Map keyed by identity | Duplicate IDs, missing values, stable order |
| Recursive tree updates | Walk path, preserve unaffected nodes | Missing IDs, delete selected node, deep nesting |
| Search/sort/paginate | Derived pipeline, stable identity | Sort mutation, nulls, page invalidated by filters |

Explain complexity using n as input size, h as depth and k as window size where applicable. Include output and recursion space, not only auxiliary collections. Native Map lookups are commonly treated as average constant-time in interview models, not a guarantee that cloning a whole Map/object is constant-time.

### DSA patterns (learn the pattern, not 100 memorized answers)

| Pattern | Representative questions | Why it fits |
|---|---|---|
| Hash map/set | Two Sum, frequency counter, group anagrams, dedupe by ID | Fast membership/counting |
| Two pointers | Palindrome, merge sorted arrays, move zeros | Monotonic traversal of two positions |
| Sliding window | Longest substring without repeats, max fixed-size subarray | Maintain valid contiguous range |
| Stack | Valid parentheses, simplify path | Last-open/first-close structure |
| Binary search | Search sorted array, first/last occurrence | Ordered predicate/search interval |
| DFS/BFS | Flatten tree, find node/path, level order, folder search | Hierarchical traversal |
| Intervals | Merge intervals, overlapping bookings | Sort then merge/compare |
| Basic DP [role-dependent] | Climbing stairs, simple tabulation | Repeated subproblems with recurrence |

Time targets for self-practice: ~20 minutes for an unseen easy, ~35 for a relevant medium. These are training targets, not universal company limits. Some companies emphasize generic DSA heavily; ask the recruiter.

### Machine coding: choose three core builds

1. **Autocomplete:** debounce + current-query safety + keyboard control + empty/loading/error/retry.
2. **Data table:** sort/filter/pagination + stable IDs + row selection; reset invalid page after filter. Clarify client versus server operations. Add tests for null values, deselection and empty results.
3. **Form wizard:** controlled values + validation + back/next + submit state; preserve drafts; do not show success before the server confirms. Associate errors with fields and focus the first invalid field.
4. Then use provided **infinite scroll, file explorer, toast system and fetch hook** briefs. Accessibility, cancellation and simple core behavior come before animation, caching or virtualization stretch goals.

**60-minute budget:** 5 clarify, 5 design state/components, 30 build core, 12 edge cases/a11y/tests, 8 demonstrate and discuss limitations. Make a working slice by minute 25. In a 90-minute interview, use extra time for tests and a requested extension—not a rewrite.

**Fast warm-ups:** tabs, accordion, modal, OTP input, pagination, star rating, timer/traffic light. Know focus, timer cleanup and stable state identity.

---

## 10. Frontend system design and advanced follow-ups [P1/P2]

Detailed framework and prompts: [System design](question-bank/07-system-design.md).

**71. Your 40–45 minute structure?** Clarify users/features/scale/device/SEO/security; define MVP; draw components and service boundaries; define data/API contracts; choose state ownership; describe normal and failure flows; discuss performance/a11y/testing/observability; compare alternatives. Don't design only a backend or only a component tree.

**72. Design a real-time editable grid.** Start with an authorized snapshot and paged/virtualized rows. Apply deltas using stable IDs and sequence/version rules; detect gaps and resync after reconnect. Keep local edits distinct from incoming server state. Define conflict handling, submit idempotency, permission changes, dirty highlighting and export limits. Bound update frequency and measure heavy renderers. Do not silently drop financially significant events just to improve FPS.

**73. Polling, SSE or WebSocket?** Polling is simple for modest freshness needs. SSE supports server-to-client events over HTTP with reconnection facilities. WebSocket supports bidirectional messaging. Discuss auth, reconnect, heartbeat, replay/resnapshot and bounded buffering. Neither a WebSocket nor React guarantees delivery order across reconnects or application-level exactly-once processing.

**74. Micro-frontends?** Justify independent ownership/deployment against duplicated dependencies, version skew, auth/routing coordination, accessibility and observability. Compare build-time packages, runtime federation and iframe isolation. Shell registration alone doesn't prove Module Federation or a specific deployment model. Share narrow contracts; don't default to a global store every app can mutate.

**75. CSR, SSR, SSG, hydration and RSC?** CSR relies on client JS for rendering; SSR produces request-time HTML; SSG produces ahead-of-time HTML, with framework-specific regeneration options. Hydration attaches client behavior to matching server output. RSC splits server/client component work and differs from SSR; a client component can still be server-rendered. Know data/cache/auth boundaries. Learn exact Next.js version semantics only if the role asks for them.

**76. Design a component library?** Define tokens, semantic APIs, accessibility behavior, controlled/uncontrolled contracts, theming, composition, tests, documentation and release/versioning policy. Prefer reusable primitives rather than a component with dozens of unrelated flags. Plan migration/deprecation and consumer feedback. A Storybook demo alone is not a design system.

### Practice design prompts

- Search/autocomplete with cache and keyboard support.
- Infinite feed with cursor pagination and scroll stability.
- Role-based dashboard with real-time updates.
- Resumable upload with progress, retry and safe file validation.
- Shopping cart with persistence, versioned prices and cross-tab behavior.
- Notification system with bounded queues and accessibility.

Always ask: What happens offline, on timeout, on permission expiry, on refresh, under rapid user input and when two people edit the same data?

---

## 11. Project defence and managerial round

Prepare two examples deeply rather than ten superficially. Complete [STAR worksheet](question-bank/08-behavioral.md) using real evidence.

### Two-minute introduction

“I have 3 years of frontend experience, mainly with React. Recently I worked on [non-confidential product purpose]. My direct responsibilities were [specific features]. I used [verified stack] and handled [one difficult issue]. I validated the result through [test/metric/customer outcome]. I’m looking for more end-to-end feature ownership and stronger technical scope.”

### Questions you must answer without bluffing

1. Trace one click from component → action/effect → request → server response → state → rendered UI.
2. Why did you choose this state boundary/library? What simpler alternative was rejected?
3. What exactly did you implement versus integrate versus inherit?
4. Which production bug did you reproduce, and which hypothesis turned out wrong?
5. How did you know a performance change helped? Which device/data volume/build did you measure?
6. What if a save succeeded but the response was lost? What if the user double-clicks?
7. How are permissions enforced server-side, not just through disabled UI?
8. What would break with 10× rows/users/update frequency?
9. Which tests would fail if your fix were reverted?
10. How was the feature released, monitored and rolled back?
11. Which review feedback changed your implementation?
12. What would you redesign now, and why wasn't it reasonable then?

For grid-heavy work, practise stable row/column identity, pending edit versus original data, null/zero formatting, server versus client sorting, validation errors, dynamic row heights, clipboard/export, permissions and stale updates. Use only details you can verify from your own work.

### Six STAR stories

- End-to-end ownership.
- Difficult bug and systematic diagnosis.
- Measured improvement (if no historical numbers, say so; don't invent them).
- Disagreement resolved through requirements/evidence.
- Helping a teammate or improving review/testing quality.
- A mistake, impact, recovery and preventive change.

Keep each to roughly 90–120 seconds. Say “I” for your actions and “we” for team outcomes. Never invent mentoring or architecture authority to sound more senior. When unfamiliar: “I haven’t used that in production. My understanding is X; I would verify Y before choosing it.”

---

## 12. Readiness assessment (not a salary predictor)

Score each category **0 = cannot explain, 1 = explain with hints, 2 = implement/explain independently, 3 = handle follow-ups and failures**.

| Category | Evidence required |
|---|---|
| JS | Closure/event loop explanation plus a tested async utility |
| React | Correct state/effects/identity in an unfamiliar component task |
| TS | Safe props/API boundary and discriminated state without unsafe casts |
| HTML/CSS/a11y | Responsive layout and complete keyboard interaction |
| Data/architecture | Cache/state/permission/retry/conflict trade-offs |
| Testing/debugging | Reproduced failure, regression test and useful measurements |
| Communication/ownership | Genuine project trace, decision and failure story |
| Timed coding | Working core, edge cases and clear complexity explanation |

**Suggested gate:** at least 18/24 across two different mocks, with no zero and at least 2 in JS, React, timed coding and communication. This is a self-imposed preparation rule, not an employer scorecard. A dashboard “confident” rating is self-report, not proof of mastery.

### Mock formats

- **JS/React (45 min):** 10 min fundamentals, 10 min output/race debugging, 20 min utility, 5 min tests/follow-ups.
- **Machine coding (60–90 min):** random core build, no AI/solution copying; tester changes one requirement at the end.
- **Design (45 min):** requirements, model, architecture, one deep bottleneck, failure/security/a11y, trade-off recap.
- **Project (30 min):** 2 min intro, 15 min contribution deep dive, 8 min behavioral, 5 min your questions.

If you fail: record the exact misconception, rederive a minimal example, add a test and repeat after ~1, 3 and 7 days. Don't merely reread the explanation.

---

## 13. Final 48 hours and interview-day sheet

### 48–24 hours before

- Read the job description; confirm round format, tools allowed and React/framework version.
- Rehearse one 60-minute core build; review mistakes rather than starting a large new topic.
- Review P0 cards closed-book, then P1 topics specific to the role.
- Check editor, Node/browser, screen share and audio; use a clean synthetic-data project.
- Prepare two project stories and three questions for the interviewer.

### Last 60–90 minutes of revision

1. **JS (15 min):** scope/closure/this, microtasks, promises, debounce, mutation and sorting.
2. **React (20 min):** state snapshots, keys, effect cleanup/deps, stale callbacks, memo/context, request races.
3. **Web (10 min):** forms, flex/grid, focus/keyboard, HTTP errors, XSS/CSRF/CORS.
4. **Data/tests (10 min):** selected-result equality, cache identity, optimistic conflicts, test query priority.
5. **Project (15 min):** trace a feature, explain a real decision and bug, confirm ownership and evidence.
6. Stop cramming; rest and allow time for setup.

### During the interview

- Clarify input, scope and assumptions before coding.
- Say what you are checking, not every keystroke.
- Choose clear working code; show loading/empty/error and keyboard behavior.
- Test happy path, empty input, boundary input and failure before saying “done.”
- If stuck, show an example and reason from first principles; accept hints.
- Explain a limitation honestly; don't label untested code production-ready.
- Leave time for questions about ownership, review culture, releases and success expectations.

### Fifteen corrections worth remembering

1. More years on a resume do not replace demonstrable scope.
2. Render does not mean DOM update.
3. `useEffect` does not always run after paint.
4. Empty dependencies do not guarantee a lifetime single invocation.
5. `useMemo` is not a correctness mechanism.
6. An inline selector is not automatically a re-render bug.
7. Context changes can update memoized consumers.
8. Abort does not undo a server mutation.
9. Promise aggregation does not cancel other work.
10. `fetch` does not reject merely for a 500 response.
11. TypeScript types and casts do not validate runtime data.
12. CORS is not authorization or a complete CSRF defence.
13. Hiding a button does not secure its API.
14. A passing happy-path test is not verification of every edge case.
15. Reading a solution is not equivalent to producing one under interview conditions.

---

## 14. Tools and trusted references

- **Recall:** [offline dashboard](practice/index.html). Search topic/P0–P2, reveal answers, record honest self-ratings; export progress before changing browser/storage.
- **Practice:** [GreatFrontEnd](https://www.greatfrontend.com/), [BFE.dev](https://bigfrontend.dev/), [Frontend Mentor](https://www.frontendmentor.io/), [LeetCode](https://leetcode.com/). Features/pricing may change; no paid resource is required to use this kit.
- **React:** [Learn React](https://react.dev/learn), especially state structure, effects and escape hatches.
- **JS/CSS/browser:** [MDN](https://developer.mozilla.org/), [web.dev](https://web.dev/learn).
- **TypeScript:** [Handbook](https://www.typescriptlang.org/docs/handbook/intro.html).
- **State:** [Redux Toolkit](https://redux-toolkit.js.org/), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview).
- **Tests:** [Testing Library](https://testing-library.com/docs/react-testing-library/intro/), [Playwright](https://playwright.dev/docs/intro), [MSW](https://mswjs.io/docs/).
- **Accessibility:** [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/); check working keyboard patterns, not just role names.
- **Measurement:** React DevTools Profiler, browser Performance/Network/Memory, Lighthouse; Excalidraw for design discussion.

Official docs are the tie-breaker for version-specific questions. Use AI for mock follow-ups and reviewing your attempt, not to generate unseen solutions during a timed self-assessment.