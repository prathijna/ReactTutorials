# System design: architecture questions for experienced and senior roles

Back to the [system design index](README.md) or the [main index](../README.md).

These came from two lists of questions for senior frontend roles. They are open
questions, so each answer below is a structure to speak from, followed by the follow-ups
to expect. Answer with what you have actually done. Where you have not done something,
say how you would approach it and why.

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

---

### [+2] D5. How do you architect a large-scale frontend application for scalability, maintainability and performance?

Asked as: "How do you architect large-scale frontend applications to ensure scalability,
maintainability, and performance?", "How do you structure codebases for scalability in
frameworks like React, Angular, or Vue?", "Explain your project architecture".

**Say this:** "At scale the problem is people and change, not code volume: many
developers changing the same codebase without breaking each other. So I design for clear
boundaries. The code is organised by feature, each feature owns its UI, state and API
calls, and exposes a small public interface. Shared code sits in lower layers: a design
system for UI, and platform modules for the API client, authentication, logging and
configuration. Dependencies point one way only, and lint rules enforce it. For
performance, every route is its own chunk, and there are budgets that the pipeline
checks. I start as one well-structured application, and split into packages or
micro-frontends only when teams actually block each other."

```mermaid
flowchart TD
  App[App shell: routing, providers, layout] --> Features
  subgraph Features
    Players[players]
    Tables[tables]
    Billing[billing]
  end
  Features --> Shared[Shared: design system, hooks, utilities]
  Features --> Platform[Platform: API client, auth, logging, config, feature flags]
  Shared --> Platform
```

Arrows show allowed imports. A feature never imports from another feature's internals,
and shared code never imports from a feature.

| Concern | Decision |
|---|---|
| Boundaries | Feature folders with a public `index`, enforced by lint rules on imports |
| Shared UI | One design system, versioned |
| Data | A query library for server data, one API client, types generated from the API contract |
| State | Local first, URL for shareable state, a small global store only where needed |
| Performance | Route-level code splitting, bundle budgets in CI, real-user monitoring |
| Quality | Strict TypeScript, lint and formatting, tests at the right levels, code review |
| Delivery | Small releases, feature flags, automated rollback |
| Decisions | Short written records of why an architectural choice was made |
| Ownership | Each feature has an owning team |

**Tricky follow-ups**

- **How do you stop it becoming a tangle?** Automated rules, not goodwill: import
  restrictions, dependency graphs checked in CI, and owners per folder.
- **Monorepo or many repositories?** A monorepo with a build tool that caches and builds
  only what changed keeps shared code in step. Separate repositories give independence
  and make sharing harder.
- **How do you change the architecture of a live product?** Gradually: new code follows
  the new structure, old code is moved when it is touched, and the old and new run side
  by side until the old is gone.
- **What does "scalable" mean on the frontend?** That adding a feature or a team does not
  slow down the build, the app or the other teams.
- **The codebase has duplicated components and tightly coupled modules. How do you
  refactor it?** In small steps, never one large rewrite. Measure first: find the
  duplicates and draw the import graph to see what depends on what. Put tests around the
  behaviour you are about to move. Merge duplicated components into one shared version,
  one consumer at a time. Break coupling by giving each feature a public entry point and
  forbidding imports of its internals with a lint rule, and move code that two features
  need down into a shared layer. Do it alongside feature work, and track the number of
  violations so progress is visible.
- **What would you do differently in your last project?** Have one honest answer.

Folder structure is in [P5](../05-project-typescript-accessibility.md). More background:
[architecture, patterns and state](../../notes/15-architecture-patterns-and-state.md).

---

### [+2] D6. Micro-frontends: what they are, how Module Federation enables them, and the trade-offs against a monolith

Asked as: "What are Micro Frontends, and how does Webpack Module Federation enable
them?", "How would you design a micro-frontend architecture for a large enterprise
application? What trade-offs would you consider?", "Explain the trade-offs between
monolithic frontend vs micro-frontend architecture with real-world scenarios".

**Say this:** "A micro-frontend architecture splits one frontend into several smaller
applications, each owned, built and deployed by a different team, and composed in the
browser into one product. It solves an organisational problem: many teams waiting on one
release. Webpack Module Federation is the most common way to do it. Each application's
build publishes a small manifest file, `remoteEntry.js`, listing the modules it exposes.
A host application, the shell, loads those modules at runtime, like lazy components.
Shared libraries such as React are declared as shared singletons, so they are downloaded
once. The price is real: more infrastructure, duplicated dependencies if versions drift,
harder testing, and the risk of an inconsistent experience. So I would only choose it
when independent deployment is worth that price."

```javascript
// Remote: the "players" application, built and deployed by its own team (webpack.config.js)
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  plugins: [
    new ModuleFederationPlugin({
      name: 'players',
      filename: 'remoteEntry.js',                        // the manifest the shell downloads at runtime
      exposes: { './PlayersPage': './src/PlayersPage' },
      shared: {
        react: { singleton: true, requiredVersion: '^18.2.0' },        // one copy of React for the whole page
        'react-dom': { singleton: true, requiredVersion: '^18.2.0' },
      },
    }),
  ],
};
```

```javascript
// Host: the shell (webpack.config.js)
new ModuleFederationPlugin({
  name: 'shell',
  remotes: { players: 'players@https://players.example.com/remoteEntry.js' },
  shared: { react: { singleton: true }, 'react-dom': { singleton: true } },
});
```

```tsx
// In the shell, a remote is used like any lazy component
const PlayersPage = lazy(() => import('players/PlayersPage'));

const playersRoute = (
  <ErrorBoundary fallback={<p role="alert">Players is unavailable right now.</p>}>
    <Suspense fallback={<p role="status">Loading…</p>}>
      <PlayersPage />
    </Suspense>
  </ErrorBoundary>
);
```

The configuration follows the webpack documentation and was not run here.

| | Monolith (one application) | Micro-frontends |
|---|---|---|
| Deployment | One release for everyone | Each team deploys alone |
| Team autonomy | Shared codebase and rules | Own codebase, own pace, possibly own stack |
| Consistency of the UI | Easy | Needs a shared design system and discipline |
| Performance | One optimised bundle | Risk of duplicated libraries and more requests |
| Local development and testing | Simple | Harder: several apps and versions must work together |
| Failure | One bug can break everything | A failed part can be isolated |
| Upgrades (for example React) | One big upgrade | Part by part, but versions can drift |
| Fits | One to a few teams | Many teams with separate release needs |

**Real-world scenarios**

| Situation | Choice | Why |
|---|---|---|
| Three teams, one product, releases every two weeks | A modular monolith | The boundaries can be folders. No infrastructure cost. |
| Twelve teams, each wanting to release daily, queueing for one pipeline | Micro-frontends | Independent deployment is the actual need |
| A company bought another product built in a different framework | Micro-frontends, composed with iframes or web components | A rewrite is not realistic |
| A small team that finds "micro-frontends" interesting | Monolith | It would pay the costs without the benefit |

**How the parts can be composed**

| Approach | When it is combined | Notes |
|---|---|---|
| npm packages | At build time | Simple, but a change needs the shell to be rebuilt and released |
| Module Federation | At runtime, in the browser | Independent deploys, shared dependencies |
| Web components | At runtime | Framework-neutral |
| Iframes | At runtime | Strongest isolation, weakest integration |
| Server or edge composition | Before the HTML reaches the browser | Good first load, more infrastructure |

**Tricky follow-ups**

- **How do micro-frontends communicate?** As little as possible: through the URL, through
  custom events or a small event bus, and through things the shell provides, such as the
  logged-in user. A shared global store couples them back together.
- **A remote is down or fails to load.** An error boundary around it shows a fallback and
  the rest of the page keeps working.
- **Two remotes need different versions of a shared library.** Singletons force one
  version, so agree on ranges. Otherwise both versions are downloaded.
- **How does the UI stay consistent?** A shared, versioned design system and shared
  design tokens.
- **Styles from one part break another.** CSS Modules, a prefix per application, or
  Shadow DOM. See [H11](../07-html-css-accessibility.md).
- **Who owns routing and authentication?** The shell owns the top-level routes, layout
  and session. Each remote owns the routes below its own path.
- **How do you test it?** Each part alone, contract tests for what it exposes, and a few
  end-to-end tests of the composed application.

More: [monolith and micro-frontends](../../notes/18-monolith-and-micro-frontends.md).

---

### [+1] D7. How would you build a scalable design system used across multiple teams and products?

**Say this:** "A design system is a product with its own users, the other teams. It has
layers. Design tokens: the colours, spacing and type as named values. Primitive
components: button, input, dialog, built once with accessibility included. Patterns:
agreed ways to combine them, such as a form layout. Around the code it needs
documentation with live examples, versioning with clear migration notes, a way for teams
to contribute, and tests that include visual and accessibility checks. I would not build
everything myself: I would put our own styling on top of an accessible headless library."

| Layer | Contents | Example |
|---|---|---|
| Tokens | Named design values, as CSS custom properties | `--color-primary`, `--space-4` |
| Primitives | Small accessible components | Button, Input, Dialog, Tooltip |
| Composites | Components built from primitives | DataTable, DatePicker, Form field |
| Patterns | Documented guidance | Form layout, empty states, error messages |

| Concern | Approach |
|---|---|
| Component API | Composition over many boolean props. Consistent prop names. Native props passed through. |
| Theming, several brands | Tokens as CSS variables. A theme is a different set of values. |
| Accessibility | Built into every primitive and tested, so product teams get it for free |
| Documentation | Storybook or similar: live examples, props, do and do not |
| Distribution | A versioned npm package, tree-shakeable, with TypeScript types |
| Versioning | Semantic versioning, a changelog, deprecation warnings before removal, codemods for large changes |
| Quality | Unit tests, visual regression tests, automated accessibility checks |
| Governance | A small core team, a contribution process, a way to request components |
| Adoption | Measure usage, help teams migrate, and listen to why they bypass it |

**Tricky follow-ups**

- **Build or buy?** Building everything is expensive, especially accessibility. A common
  choice is a headless library for behaviour (Radix, React Aria) with your own styles.
- **Teams use different frameworks.** Ship tokens for everyone, and build components as
  web components, or maintain a wrapper per framework.
- **A team needs something the system does not have.** They build it locally first. If a
  second team needs it, it is promoted into the system.
- **How do you make a breaking change?** Deprecate first, ship both for a release, give
  a migration guide or codemod, then remove.
- **How do you know it is working?** Adoption per product, fewer duplicated components,
  faster delivery of new screens, and fewer accessibility defects.

Reusable components in general: [R28](../08-react-more.md).

---

### [+2] D8. What is your approach to managing state in large applications?

**Say this:** "I do not pick one tool for all state. I classify it first, because each
kind has a different owner and lifetime. Server data goes into a query cache, which
handles caching, refetching and invalidation. Anything the user should be able to share
or restore, such as filters and the page number, goes in the URL. State used by one
component stays local. What remains, truly global client state such as the session and
theme, is small, and goes in Context or a small store. I add Redux Toolkit when there is
a lot of shared client-side state with complex updates and several teams that benefit
from one predictable pattern and good DevTools."

| Kind of state | Where | Tool |
|---|---|---|
| Server data | A cache keyed by request | TanStack Query, RTK Query, SWR |
| Shareable UI state | The URL | Router search params |
| Local UI state | The component | `useState`, `useReducer` |
| Form state | The form | React Hook Form |
| Global client state that changes rarely | Context | `createContext` |
| Global client state that changes often | A store with selectors | Zustand, Redux Toolkit |
| State that must survive a refresh | Storage, loaded at start | `localStorage`, IndexedDB |

**Rules that keep it manageable**

- One source of truth for each piece of data. Never copy server data into a second store.
- Derive values instead of storing them.
- Keep state as low in the tree as possible, and lift it only when a sibling needs it.
- A store per feature, with selectors, rather than one giant global object.
- Normalise collections by id when the same entity appears in several places.

**Tricky follow-ups**

- **Redux, Zustand or Context?** See [R7](../02-react-hooks-state-performance.md).
- **Where should server data live?** See [R10](../02-react-hooks-state-performance.md).
- **State shared between micro-frontends.** Keep it minimal and owned by the shell. See
  D6.
- **State across tabs and devices.** See [D4](02-design-problems.md).
- **How do you debug state at scale?** DevTools with an action log, selectors that are
  unit tested, and state transitions kept in pure functions.

---

### [+3] D9. How do you optimise and diagnose performance at scale? Core Web Vitals and the tools

Asked as: "How do you optimize frontend performance for high-traffic, data-intensive
applications?", "How do you diagnose and fix performance bottlenecks in a production
React app with millions of users?", "Describe a situation where you significantly
improved page load speed or Core Web Vitals", "How would you measure webpage performance
and identify bottlenecks?", "Explain Core Web Vitals and the tools used to measure
performance".

**Say this:** "I treat performance as a loop: measure, find the biggest problem, fix it,
verify, and then guard it. With millions of users I start from real-user data, not my
laptop: Core Web Vitals at the 75th percentile, split by page, device and country, to see
who is slow and where. Then I reproduce that case in the lab with throttling and profile
it. Loading problems are usually too much JavaScript, large images, or slow or chained
requests. Runtime problems are usually too many re-renders, too many DOM nodes, or long
tasks. I ship the fix behind a flag, compare the field numbers, and add a budget to the
pipeline so it does not come back."

| Metric | Measures | Good (75th percentile) | Typical causes | Typical fixes |
|---|---|---|---|---|
| LCP, Largest Contentful Paint | When the main content appears | 2.5s or less | Slow server, large image, render-blocking CSS or JS | CDN, caching, image optimisation, preload, server rendering |
| INP, Interaction to Next Paint | How quickly the page responds to input | 200ms or less | Long JavaScript tasks, heavy re-renders, large DOM | Split long tasks, memoise, virtualise, defer non-urgent work |
| CLS, Cumulative Layout Shift | How much content jumps | 0.1 or less | Images without dimensions, late banners, web fonts | Reserve space, set sizes, `font-display` |

Two supporting metrics: TTFB (time to first byte, the server and network part) and FCP
(first contentful paint).

| Tool | Kind of data | Use it for |
|---|---|---|
| `web-vitals` library, sent to analytics | Field: your real users | The truth about production, by segment |
| Chrome UX Report, PageSpeed Insights | Field: public Chrome data | Quick overview, comparison with competitors |
| Lighthouse | Lab: one simulated load | Finding opportunities, checks in CI |
| DevTools Performance panel | Lab | Long tasks, layout, what the main thread is doing |
| DevTools Network panel | Lab | Waterfalls, payload sizes, caching |
| React DevTools Profiler | Lab | Which components render, how often and why |
| Bundle analyser | Build | What is inside the JavaScript bundles |
| WebPageTest | Lab, real devices and locations | Filmstrips and detailed waterfalls |

| Area | Techniques |
|---|---|
| Less JavaScript | Route-level code splitting, lazy loading, removing unused dependencies, tree shaking |
| Faster delivery | CDN, compression, HTTP/2 or HTTP/3, long caching of hashed files, preconnect |
| Images | Modern formats, responsive sizes, lazy loading, dimensions set |
| Data | Parallel requests, pagination, caching with stale-while-revalidate, prefetching |
| Rendering | Virtualised lists, memoisation where measured, state kept low, transitions |
| Main thread | Web Workers for heavy work, breaking up long tasks, debouncing |
| First render | Server rendering or static generation where it helps |

**"Describe a situation where you improved performance"**

Structure it: the metric and its value before, how you found the cause, what you
changed, the value after, and how you made sure it stayed. Use real numbers from your own
work. Do not invent them: the follow-up is always "how did you measure that?".

**Tricky follow-ups**

- **Lab vs field data.** Lab data is repeatable and good for debugging. Field data is
  what users experience. A fix is proven when the field data improves.
- **It is fast for you and slow for users.** Segment by device and network. Reproduce
  with CPU and network throttling on a mid-range phone profile.
- **Why the 75th percentile?** So that most users, not only the average one, have a good
  experience.
- **How do you stop regressions?** Budgets in CI for bundle size and Lighthouse scores,
  and alerts on the field metrics.
- **What do you fix first?** The largest contributor on the most visited pages for the
  largest affected group.

More: [R11](../02-react-hooks-state-performance.md),
[R13](../02-react-hooks-state-performance.md) and [R25](../08-react-more.md).

---

### [+1] D10. How do you implement caching strategies on the frontend?

**Say this:** "Caching happens in layers, and I decide per kind of resource. Static files
with a hash in the name are cached for a year in the browser and on the CDN, because a
new version has a new name. The HTML is always revalidated, so a deploy is picked up.
API data is cached in memory by a query library with stale-while-revalidate: show what we
have at once, refresh in the background, and invalidate after a mutation. A service
worker adds offline support where the product needs it. The hard part is never storing.
It is invalidation, and making sure personal data is never cached where someone else
could get it."

| Resource | Where it is cached | Rule |
|---|---|---|
| JS, CSS, fonts, images with hashed names | Browser and CDN | `max-age` of a year, `immutable` |
| `index.html` | Revalidated every time | `no-cache` |
| Public API data | CDN and browser, for a short time | `s-maxage` with `stale-while-revalidate` |
| Personal API data | In memory only, per session | `private` or `no-store`, plus the query cache |
| Data needed offline | Service worker cache or IndexedDB | A strategy chosen per route |

The headers and the layers are explained in
[W10](../09-web-apis-and-production.md), and service workers in
[W9](../09-web-apis-and-production.md).

**Tricky follow-ups**

- **How do you invalidate?** For files, by changing the name. For API data, by
  invalidating query keys after a mutation, by a time limit, or by a push from the
  server.
- **A user logs out and another logs in on the same machine.** Clear the in-memory cache
  and anything persisted, and make sure responses were not stored by a shared cache.
- **Stale-while-revalidate shows old data briefly.** That is acceptable for a feed and
  not for a bank balance. Choose per screen.
- **Two components need the same data.** They share a cache entry by key, so there is one
  request.
- **Prefetching.** Load data or code for the likely next screen on hover or when a link
  becomes visible.

---

### [+1] D11. How would you design frontend error monitoring and observability for a large-scale application?

**Say this:** "The goal is to learn about a problem before users report it, and to have
enough context to fix it. I think of it as a pipeline. Capture: uncaught errors,
unhandled promise rejections, errors caught by error boundaries, failed API calls, and
performance metrics. Enrich: every event carries the release version, the route, the
browser, an anonymous session id, the recent user actions, and the trace id of the
request, so it can be joined to backend logs. Transport: events are batched and sampled,
and sent in a way that survives the page closing. On the server they are grouped, and
stack traces are decoded with private source maps. Then alerts on new errors, on spikes,
and on a release that is worse than the previous one, routed to the team that owns that
part."

```mermaid
flowchart LR
  A[Capture: errors, rejections, boundaries, API failures, web vitals] --> B[Enrich: release, route, device, session, breadcrumbs, trace id]
  B --> C[Transport: batch, sample, sendBeacon]
  C --> D[Process: group, decode with source maps, remove personal data]
  D --> E[Alert: new issue, spike, release regression]
  D --> F[Dashboards and release health]
  E --> G[Owning team: triage, fix, verify]
```

| Signal | Question it answers |
|---|---|
| Errors | What broke, where, for whom, and since which release? |
| Real-user metrics | Is it slow? For which pages, devices and regions? |
| Traces | For this one slow or failed request, where did the time go across services? |
| Logs and breadcrumbs | What did the user do just before? |
| Session replay | What did the user actually see? |
| Business metrics | Did sign-ups or orders drop even though nothing reported an error? |

**Design decisions**

- **Privacy:** remove tokens, passwords and personal data before sending. Mask inputs in
  session replay.
- **Sampling:** all errors, but only a share of performance events and replays, to
  control cost.
- **Source maps:** uploaded to the monitoring tool in the pipeline, not served publicly.
- **Noise:** filter errors from browser extensions and old browsers, and group
  duplicates, or nobody will read the alerts.
- **Ownership:** each error is routed to the team that owns the code, by route or by
  file path.
- **Targets:** agree objectives, such as a share of sessions without a crash, and alert
  when they are at risk.

**Tricky follow-ups**

- **An error is not in the console and not in monitoring.** It was swallowed by a
  `catch`, or it is a wrong result that throws nothing. Add explicit reporting, and
  watch business metrics.
- **How do you link a frontend error to a backend log?** A trace id generated for the
  request and sent as a header, recorded on both sides.
- **How do you know a release is bad?** Compare its error rate and Web Vitals with the
  previous version during a staged rollout.
- **Monitoring vs observability.** Monitoring tells you that something known has gone
  wrong. Observability is having enough data to investigate something you did not
  predict.

How to tell that production is down: [W7](../09-web-apis-and-production.md). Global
handlers and an error boundary: [P2](../05-project-typescript-accessibility.md).

---

### [+3] D12. What strategies do you use for frontend security, and how do you protect sensitive data?

Asked as: "What strategies do you use to improve frontend security (XSS, CSRF, etc.)?",
"How would you secure sensitive data in a frontend-heavy application (tokens, storage,
API calls)?"

**Say this:** "I start from one rule: the browser is not a trusted place. Anything sent
to it can be read, and anything it sends can be forged, so real enforcement is on the
server. On the frontend I reduce what an attacker can do. Against XSS: the framework's
escaping, no raw HTML without sanitising, and a Content Security Policy. Against CSRF:
`SameSite` cookies and a CSRF token. For tokens: an `httpOnly` cookie or memory, never
`localStorage`. For the strictest cases I use a backend-for-frontend, so tokens never
reach the browser at all. And I treat dependencies and third-party scripts as part of the
attack surface."

| Area | Measure |
|---|---|
| XSS | Escaped output, sanitised HTML, CSP with nonces, no `eval`, Trusted Types |
| CSRF | `SameSite` cookies, CSRF token, checking the `Origin` header |
| Tokens and sessions | `httpOnly`, `Secure` cookies, short-lived access tokens, rotation, or a backend-for-frontend |
| Sensitive data on screen | Send only what the screen needs, mask values, no sensitive data in URLs |
| Sensitive data at rest | Not in `localStorage`. `Cache-Control: no-store`. Cleared on logout. |
| Dependencies | Lock file, automated audits, review of new packages, pinned versions |
| Third-party scripts | Load as few as possible, Subresource Integrity, sandboxed iframes |
| Transport and headers | HTTPS with HSTS, `frame-ancestors`, `X-Content-Type-Options`, a referrer policy |
| Logging | No tokens or personal data in logs, analytics or error reports |
| Process | Threat modelling for new features, security review, penetration tests |

**The backend-for-frontend pattern**

The browser talks only to your own backend, with a session cookie. That backend holds the
access and refresh tokens and calls the other APIs. No token ever exists in JavaScript,
so XSS cannot steal one.

**Tricky follow-ups**

- **Can you encrypt data in the browser to keep it secret?** The key would be in the
  browser too, so it only obscures. Keep the secret on the server.
- **A compromised npm package.** It runs with the same rights as your own code. Lock
  files, audits, a strict CSP and fewer dependencies limit the damage.
- **What does CSP stop, exactly?** Inline and injected scripts that are not on the
  allow-list or do not carry the nonce.
- **Open redirect.** A "return to" address taken from the URL must be checked against an
  allow-list of paths on your own site.
- **Clickjacking.** `frame-ancestors 'none'` stops your pages being framed by another
  site.

The attacks with examples are in [W2](../09-web-apis-and-production.md), and
authentication in [A9](../03-react-api-and-auth.md).

---

### [+1] D13. How do you handle accessibility at scale across a large application?

Asked as: "How do you handle accessibility (a11y) at scale across a large application?",
"How do you approach accessibility and ensure inclusive user experiences?"

**Say this:** "Fixing pages one at a time does not scale, so I build accessibility into
the system and the process. The design system's components are accessible by default, so
every team that uses a dialog or a select gets focus handling and ARIA without thinking
about it. Automated checks run at every stage: a lint plugin while coding, axe in
component and end-to-end tests, and a check in the pipeline. Automation finds only part
of the problems, so the key user journeys are also tested by hand with a keyboard and a
screen reader. Accessibility is in the Definition of Done, designs are reviewed for
contrast and focus order before they are built, and defects are tracked like any other
defect."

| Stage | Practice |
|---|---|
| Design | Contrast, focus order, target sizes and error messages reviewed before development |
| Components | Accessible primitives in the design system, documented with keyboard behaviour |
| Coding | `eslint-plugin-jsx-a11y`, semantic HTML first |
| Tests | Queries by role and name in Testing Library. axe in unit and end-to-end tests. |
| Pipeline | Automated accessibility checks that can fail a build for new violations |
| Manual | Keyboard and screen reader testing of key journeys each release |
| Process | In the Definition of Done. Defects have severity and owners. |
| People | Training, and an accessibility champion in each team |
| Evidence | Regular audits against WCAG 2.2 AA, and feedback from users with disabilities |

**Tricky follow-ups**

- **An existing product with hundreds of issues.** Audit, prioritise by user impact and
  by how often the component is used, fix shared components first, and stop new issues
  with automated checks.
- **How much do automated tools catch?** Only part: missing labels, contrast, invalid
  ARIA. They cannot judge whether the experience makes sense.
- **Who is responsible?** Everyone in their own role: design, development, QA and
  product. One specialist cannot review everything.
- **How do you keep third-party components accessible?** Evaluate them before adopting,
  and wrap them so they can be replaced.

The basics, WCAG and ARIA are in [H14](../07-html-css-accessibility.md).

---

### D14. Design a CI/CD pipeline optimised for frontend applications. What would you include?

**Say this:** "The pipeline has two jobs: give fast feedback on every pull request, and
make releases boring. On a pull request it installs from the lock file with caching, runs
lint and type checking, unit and component tests, and a production build, checks the
bundle size against a budget, and deploys a preview that reviewers can open. End-to-end
smoke tests, accessibility checks and a Lighthouse run go against that preview. On merge,
the app is built once. The files have hashed names and go to a CDN with long cache
times, and the same build is promoted through the environments with configuration
supplied from outside. Production gets a gradual rollout, smoke tests, and an automatic
rollback if the error rate rises. Source maps are uploaded to the monitoring tool."

```mermaid
flowchart LR
  PR[Pull request] --> I[Install with cache] --> L[Lint and type check] --> T[Unit and component tests] --> B[Build]
  B --> S[Bundle size budget] --> P[Preview deployment] --> E[E2E smoke, accessibility, Lighthouse]
  E --> M[Merge]
  M --> A[Build once: hashed assets] --> C[Upload assets to CDN] --> SIT[Deploy to SIT] --> U[UAT or staging]
  U --> R[Production: gradual rollout] --> W[Smoke test and monitor] --> X{Error rate up?}
  X -->|yes| RB[Automatic rollback]
  X -->|no| D[Rollout to everyone]
```

| Frontend-specific point | Why |
|---|---|
| Preview deployment per pull request | Designers, QA and reviewers see the change, not only the diff |
| Bundle size and performance budgets | A regression is caught before it ships |
| Hashed file names and immutable caching | Old and new versions can coexist, and caching is safe |
| HTML deployed last and never cached for long | A page never points at files that do not exist yet |
| Keep the previous version's files for a while | Tabs still open on the old version can load their chunks |
| Build once, configure at runtime | The tested build is the released build |
| Source maps uploaded privately | Readable stack traces without publishing the source |
| Rollback by pointing to the previous build | Fast, with no rebuild |
| Feature flags | Deploying is separated from releasing |

**Tricky follow-ups**

- **How do you keep it fast?** Cache dependencies and build output, run jobs in
  parallel, and in a monorepo build and test only what changed.
- **Flaky end-to-end tests.** Keep that suite small and focused on critical journeys,
  fix or quarantine flaky tests, and never get used to pressing "re-run".
- **Where do secrets go?** In the CI tool's secret store, injected at deploy time, never
  in the repository or the client bundle.
- **Frontend and backend released separately.** Backward-compatible API changes, and the
  backend first when the frontend needs something new.
- **How do you know a deploy succeeded?** Smoke tests pass, and the error rate and Web
  Vitals of the new version are no worse than the old one.

Reducing pipeline problems: [W15](../09-web-apis-and-production.md). More:
[build, deploy and scale](../../notes/19-build-deploy-and-scale.md).

---

### D15. Explain your approach to testing frontend applications (unit, integration, E2E)

**Say this:** "I spread tests over levels and put most effort where the confidence per
minute is highest. Static checks, TypeScript and lint, catch a whole class of mistakes
for free. Unit tests cover pure logic: reducers, utilities, hooks. Component and
integration tests are the largest group: they render a component the way a user sees it,
with the network mocked, and assert on what is on screen, not on implementation details.
A small number of end-to-end tests in a real browser cover the journeys the business
cannot afford to break, such as login and checkout. On top I add visual regression and
automated accessibility checks for shared components."

| Level | What it covers | Tools | How many |
|---|---|---|---|
| Static | Types, obvious mistakes | TypeScript, ESLint | Always on |
| Unit | Pure functions, reducers, hooks | Jest or Vitest | Many, fast |
| Component and integration | A component or page with its children, network mocked | React Testing Library, MSW | Most of the effort |
| End-to-end | Critical journeys in a real browser against a real or test backend | Playwright, Cypress | Few |
| Visual regression | Unintended visual changes | Chromatic, Playwright screenshots | Shared components |
| Accessibility | Detectable WCAG violations | axe | In component and E2E tests |
| Contract | The API still matches what the frontend expects | Pact, schema validation | Per API |

**Principles**

- Test behaviour the user can see: find elements by role and text, click, and assert on
  the result. Tests that check internal state break on every refactor.
- Mock at the network boundary, not inside your own modules.
- Always test the unhappy paths: loading, error, empty, and a response that arrives late.
- A bug gets a failing test first, then the fix.
- Coverage is a signal for finding untested areas, not a target to maximise.

**Tricky follow-ups**

- **Why few end-to-end tests?** They are slow, they fail for unrelated reasons, and they
  are expensive to maintain.
- **How do you test a custom hook?** Through a component that uses it, or with
  `renderHook`.
- **How do you test asynchronous UI?** Wait for the result to appear (`findBy`,
  `waitFor`), with fake timers for debounce and timeouts. Never sleep for a fixed time.
- **What do you not test?** Third-party libraries, trivial markup and implementation
  details.
- **A flaky test.** Find the cause, usually timing or shared state. Do not just retry.

More: [testing question bank](../../question-bank/06-testing.md).

---

### D16. How do you handle API integration, and how do you collaborate with backend teams?

Asked as: "How do you handle API integration and manage asynchronous data flows
efficiently?", "How do you collaborate with backend teams to ensure seamless end-to-end
functionality?"

**Say this:** "The work starts before any code: we agree the contract. The frontend and
backend define the endpoints, the shapes, the error format and the pagination together,
written as an OpenAPI or GraphQL schema. From that I generate TypeScript types and a mock
server, so I can build the whole screen while the real API is still in progress, and the
compiler tells me when the contract changes. In the code there is one API layer that
handles authentication, errors and retries, and a query library on top for caching,
loading and error states. Then we integrate early in a shared environment instead of at
the end, and debug together using a trace id that both sides log."

| Stage | Practice |
|---|---|
| Design | Contract first: endpoints, fields, nullability, errors and pagination agreed and written down |
| Build in parallel | Types generated from the contract. A mock server (for example MSW) answers with the agreed shapes. |
| Code structure | One API client, a function per endpoint, a query library for async state |
| Async flows | Parallel requests, cancellation, deduplication, optimistic updates, retry with backoff |
| Integration | Early and often in SIT, not in the last days of the sprint |
| Change | Backward-compatible changes, versioning for breaking ones, deprecation notices |
| Debugging | A trace id per request, visible in frontend error reports and backend logs |
| Release | Feature flags to coordinate, and the backend deployed first when the frontend depends on it |

**Tricky follow-ups**

- **The API is not ready and the sprint has started.** Build against the mock generated
  from the contract. Integration is then a switch of base URL.
- **The backend changed a field without telling you.** Generated types or contract tests
  in the pipeline make this a failed build, not a production bug.
- **The API does not fit the screen** (ten calls for one page). Ask for an endpoint
  shaped for the screen, or add a backend-for-frontend layer.
- **Who decides the shape of the API?** Both. The frontend knows what the screen needs,
  and the backend knows what is cheap and safe to provide.
- **A disagreement about where a bug is.** Reproduce it with the raw request and
  response. The contract decides who is right.

Related: [A1](../03-react-api-and-auth.md), [W3](../09-web-apis-and-production.md),
[W4](../09-web-apis-and-production.md) and [W16](../09-web-apis-and-production.md).

---

### [+1] D17. How do you ensure cross-browser compatibility and responsive design across devices?

**Say this:** "I start by deciding which browsers we support, from our own analytics,
and write it down as a browserslist configuration. The build tools use that list to
transpile JavaScript, add polyfills and prefix CSS. In code I use feature detection, not
browser detection, and progressive enhancement: the core works everywhere and newer
features are added where they are supported. Then I test on the real engines, Chromium,
Firefox and WebKit, automatically in the pipeline with Playwright, and on real phones
for the main journeys, because Safari on iOS is where most surprises are."

| Layer | Practice |
|---|---|
| Policy | A written support list based on analytics, as a `browserslist` |
| JavaScript | Transpile to the target, polyfill only what the targets lack |
| CSS | Autoprefixer, `@supports` for newer features, sensible fallbacks |
| Detection | Check for the feature (`'IntersectionObserver' in window`), never the browser name |
| Testing | Playwright on Chromium, Firefox and WebKit in CI. Real devices for key flows. |
| Monitoring | Errors and Web Vitals split by browser, to find problems on browsers you do not use |

```css
.layout { display: flex; flex-wrap: wrap; }          /* works everywhere */

@supports (display: grid) {
  .layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }   /* better where available */
}
```

**Differences that come up in practice**

- Safari on iOS: `100vh` includes the area under the address bar (use `100dvh`), inputs
  with a font size under 16px zoom the page, and date strings such as `2026-12-18 10:00`
  do not parse (use the ISO format with a `T`).
- Every browser on iOS uses WebKit, so "Chrome on iPhone" behaves like Safari.
- Scrollbars take space on Windows and not on macOS, which can shift layouts.
- Default form control styles differ, so set them explicitly.
- Hover does not exist on touch devices.

**Troubleshooting an intermittent glitch that users report in some browsers**

1. **Collect facts.** Which browser and version, which device and operating system, what
   the user did, and a screenshot or recording. "Intermittent" usually means it depends
   on timing, data or screen size.
2. **Look at monitoring.** Group errors and Web Vitals by browser and version. A problem
   that appears in one engine only narrows the search at once.
3. **Reproduce on the real engine.** Chromium, Firefox and WebKit behave differently, and
   every browser on an iPhone is WebKit. Use real devices or a device cloud, not only a
   resized desktop window.
4. **Rule out the environment.** Try a clean profile: extensions, zoom level, dark mode,
   reduced motion and an old cached bundle all change behaviour.
5. **Make timing worse on purpose.** Throttle the network and the CPU. A race that shows
   up one time in twenty then shows up every time.
6. **Bisect.** Find the release that introduced it, then remove CSS or components until
   the glitch disappears.
7. **Fix and guard.** Use feature detection or a fallback, add a test that runs on that
   engine in the pipeline, and watch the error rate for that browser after release.

| Typical cause | Where it shows |
|---|---|
| A CSS feature without support or with a different default | Older Safari, older Android browsers |
| A race between loading and rendering (fonts, images, data) | Slow networks and slow devices |
| Layout that depends on the scrollbar or the viewport height | Windows vs macOS, mobile address bar |
| Date and number parsing or formatting | Safari, and other locales |
| A browser extension changing the page | Individual users, never reproducible in a clean profile |
| An old bundle still cached after a deploy | Shortly after each release |

**Tricky follow-ups**

- **Why not detect the browser from the user agent?** The string is unreliable and
  changes. Detecting the feature answers the real question.
- **A feature is missing in one supported browser.** A polyfill if one exists, otherwise
  a simpler fallback for that browser.
- **How do you decide to drop a browser?** By its share of your users and the cost of
  supporting it, agreed with the product owner.
- **Polyfills make the bundle bigger for everyone.** Target modern browsers in the main
  bundle and load polyfills only where needed.

Responsive layout techniques are in [P4](../05-project-typescript-accessibility.md).

---

### [+1] D18. What is your experience with SSR, SSG, and frameworks like Next.js?

**Say this:** "I choose the rendering mode per page, by two questions: is the content the
same for everyone, and how fresh must it be? The same for everyone and rarely changing:
generate it at build time. The same for everyone but changing: regenerate it on a timer.
Personal or always fresh, and needing fast first content or SEO: render it on the server
per request. Behind a login, where SEO does not matter: client rendering is fine. Next.js
lets me mix these in one application, and Server Components keep code that does not need
interactivity out of the browser bundle."

| Page | Mode | Why |
|---|---|---|
| Marketing page, documentation, blog | Static generation (SSG) | The same for everyone, fastest, cacheable on a CDN |
| Product list, prices | Incremental regeneration (ISR) | Shared content that changes, slight staleness is fine |
| Search results, a personal feed | Server rendering (SSR) | Fresh or personal, and first content matters |
| Dashboard behind a login | Client rendering (CSR) | No SEO need, highly interactive |

State your real experience plainly: which of these you have used in a project, and which
you know from study. How SSR and hydration work, and Next.js optimisation, are in
[R16](../02-react-hooks-state-performance.md). Hydration mismatches are in
[R34](../08-react-more.md). More:
[SPA, MPA, routing and rendering](../../notes/16-spa-mpa-routing-and-rendering.md).

---

### D19. Describe a complex frontend system you built. What differentiates a senior frontend developer?

Asked as: "Describe a complex frontend system you built. What architectural decisions
made the biggest impact?", "What differentiates a senior frontend developer from others
in terms of business impact and technical leadership?"

**"Describe a complex system you built"**

Pick one system from your own work and prepare it in this order:

1. **What it was and who used it.** One or two sentences, in business terms.
2. **What made it complex.** Scale of data, real-time updates, many teams, permissions,
   legacy constraints.
3. **Your role.** What you designed and built, what the team did, what you inherited.
4. **Two or three decisions that mattered.** For each: the options, the choice, the
   reason, and the cost.
5. **The result.** What improved, with a real measurement if you have one.
6. **What you would change now.** One honest point.

Draw it if you can: a box diagram is easier to follow than a description. Your project
notes are in [PROJECT-PRIMARY-PLUS.md](../../PROJECT-PRIMARY-PLUS.md), and the structure
for a production-issue story is in
[P1](../05-project-typescript-accessibility.md).

**"What makes a developer senior"**

**Say this:** "It is less about knowing more APIs and more about the scope of what you
take responsibility for. A senior developer owns outcomes, not tickets: they ask what
problem the feature solves and whether it worked after release. They make trade-offs
explicit and tie them to the business, for example what a second of load time costs.
They reduce risk before it happens, with monitoring, rollback plans and small releases.
And they make the people around them better through reviews, mentoring, documentation
and shared standards. They also know when not to build something."

| | Mid-level | Senior |
|---|---|---|
| Scope | A feature or a ticket | A product area, across teams |
| Starting point | "How do I build this?" | "What problem are we solving, and is this the simplest way?" |
| Decisions | Follows the existing pattern | Chooses the pattern, explains the trade-off, writes it down |
| Quality | Tests their own code | Sets up what keeps everyone's code safe: pipeline checks, monitoring, standards |
| When things break | Fixes the bug | Fixes the bug, finds the cause in the process, and prevents the next one |
| Team | Asks for help | Unblocks others, reviews, mentors |
| Communication | With developers | Also with product, design and stakeholders, in their terms |
| Measure of success | The task is done | The users and the business got the result |

**How to answer honestly at your level**

Do not claim a title or years you do not have. Give examples of the behaviours instead:
a time you questioned a requirement and saved work, added monitoring that caught a
problem early, improved something for the whole team, or helped a colleague. Those are
what the question is looking for.

**Tricky follow-ups**

- **Tell me about a technical decision you disagreed with.** What you proposed, how you
  argued it, what was decided, and how you supported the decision afterwards.
- **How do you balance speed and quality?** By agreeing what "good enough" means for
  this feature, and being explicit about the debt taken on and when it will be paid.
- **How do you mentor?** A concrete example: pairing, review comments that explain why,
  a short document or session.
- **How do you measure your impact?** In results: a metric that moved, time saved,
  incidents avoided.

More behavioural questions:
[behavioural question bank](../../question-bank/08-behavioral.md).

---

Next: [More design problems](04-more-design-problems.md)
