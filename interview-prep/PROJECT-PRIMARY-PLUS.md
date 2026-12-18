# Primary Plus — Project Notes for Interviews

> Talking points about the Primary Plus platform, based on the code in `Pplus_Repos`.
> Lines marked *(inferred)* come from reading the code, not from documentation. Check them before you state them as fact.
> **Confidentiality:** in an interview, talk about architecture and decisions. Don't share internal hostnames, Nexus URLs, DB schema/table names, cookie names, or client data.

---

## 1. Elevator pitch (30 seconds)

> "I work on **Primary Plus**, an internal **Debt Capital Markets (DCM) primary issuance platform** at a global bank. Syndicate desks use it to create bond deals, run the **order book** while investors place orders, **allocate** bonds, manage **hedges**, and look after reference data for issuers, investors, syndicate banks and securities. External users also get a separate view.
> The front end is a **micro-frontend architecture**. A React 18 **shell** (`dcm-ob-primary-plus`) hosts about 16 independently deployed React MFEs. Each MFE has its own Node/Express server, registers through a reverse-proxy layer (**Cranker**), and uses a shared in-house design system (**Evolve React Lib**). Releases are gated by a **post-deployment Cucumber + Playwright sanity pack** that runs per service and stores its results in Oracle."

---

## 2. Business domain (be ready to explain simply)

| Term | Meaning |
|---|---|
| DCM | Debt Capital Markets: raising money for issuers (corporates, sovereigns, SSAs) by issuing bonds |
| Deal / Tranche | A bond issuance. One deal can have several tranches (for example 5y EUR and 10y USD) |
| Order book | Investor demand collected during bookbuilding: orders per tranche, limits, IOIs |
| Allocation | Deciding how many bonds each investor actually gets when the book closes |
| Hedge book | Hedging and swap-related orders tied to a deal |
| Syndicate | The group of banks running the deal (lead managers, bookrunners) |
| IssueNet / DRB | External bookbuilding and invitation platforms the system integrates with |
| Bill & Deliver | Post-allocation settlement and billing workflow |

Lifecycle to walk through: **Create Deal → Deal Control (validate, open books) → Invitations → Order Book → Allocation → Hedge → Bill & Deliver → Historical Deals**.

---

## 3. High-level architecture

```mermaid
flowchart LR
    U[User browser] --> C[Cranker router / reverse proxy]
    C --> SHELL[dcm-ob-primary-plus<br/>Shell: React 18 + Redux Toolkit]
    SHELL -- iframe + postMessage --> M1[orderbook-ui]
    SHELL -- iframe + postMessage --> M2[allocation-ui]
    SHELL -- iframe + postMessage --> M3[deals-ui / create-deal-ui / deal-control-ui]
    SHELL -- iframe + postMessage --> M4[hedgebook / historical / external-*]
    SHELL -- iframe + postMessage --> M5[*-data-management-ui / entitlements-ui]
    M1 & M2 & M3 & M4 & M5 --> API[Backend Java microservices<br/>via Express proxy]
    TAP[dcm-ob-testautomationpack<br/>Cucumber + Playwright] -. post-deploy sanity .-> C
    TAP --> DB[(Oracle: test results)]
    LIB[evolve-react-lib<br/>shared design system] -. npm dependency .-> SHELL & M1 & M2
```

### 3.1 Shell / container: `dcm-ob-primary-plus`
- **Stack:** React 18.2, TypeScript 4.x, Webpack 5, Redux Toolkit with listener middleware (`client/app/redux/store.ts`, `registerListeners.ts`).
- **MFE composition is iframe-based, not Module Federation.** See `client/app/Iframe.tsx` and `client/app/Body.tsx`.
  - Navigation is driven by `selectedApp` in Redux and shows the matching iframe. There's no react-router in the shell *(inferred)*.
  - The menu comes from `client/app/menuOptions.ts` and uses the `Menu` component from evolve-react-lib.
- **Cross-MFE communication:** `window.postMessage` from the shell to iframes, and `window.parent.postMessage` from MFEs to the shell. Message types include:
  - `changeMenu`: an MFE asks the shell to switch to another app, for example from the order book to allocation.
  - `permissionsUpdated`: sent by entitlements after RBAC changes.
  - `validateMissingProductCoverageForNavigation` / `...Result`: lets deal-control block navigation.
  - `lastCellTabbed`: keyboard focus handoff from the deals grid.
- **Evolve runtime** (`@hsbc/evolve-runtime`): `runtime.injectUITools()` in every MFE entry, plus an "opening context" API so one app can open another with context.
- **Auth / entitlements:** session cookie per user group, with a dev fallback token (`server/utils/session.js`). The shell loads user-group privileges through Redux listeners (`userGroupPrivilegesListener.ts`) and hides menu items the user isn't entitled to.
- **Server:** Express (`server/server-express.js`) with proxy middleware to backend APIs, `helmet` for security headers, and Cranker registration (`server/server-cranker.js`). The region (UK/HK/US) is derived in `server/utils/environment.js`.

### 3.2 Micro-frontends (16)

| MFE | Purpose |
|---|---|
| `dcm-ob-create-deal-ui` | Create/edit deal termsheet and tranche setup |
| `dcm-ob-deal-control-ui` | Deal control workflow, validations, navigation gating |
| `dcm-ob-deals-ui` | Current deals board, invitation shortcuts |
| `dcm-ob-orderbook-ui` | Internal order book: deal/tranche/order grids, edits, exports, custom views |
| `dcm-ob-allocation-ui` | Allocation modelling and editing per tranche |
| `dcm-ob-hedgebook-ui` | Hedge/switch orders and actions |
| `dcm-ob-historical-deals-ui` | Archived deals with filters |
| `dcm-ob-external-deals-ui` | Deals view for external (non-bank) users |
| `dcm-ob-external-orderbook-ui` | Order entry/management for external users |
| `dcm-ob-issuenet-invitation-ui` | IssueNet/DRB invitation prepare/send/save |
| `dcm-ob-entitlements-ui` | User entitlements, RBAC manager, access-request approvals |
| `dcm-ob-investor-data-management-ui` | Investor master data and party mapping |
| `dcm-ob-issuer-data-management-ui` | Issuer / legal-entity master data |
| `dcm-ob-syndicate-data-management-ui` | Syndicate bank reference data |
| `dcm-ob-securities-instruments-ui` | Securities/instruments reference data |
| `dcm-ob-bnd-admin-ui` | Bill & Deliver admin: books, traders, sales reference tables |

**Common MFE structure:**
```
dcm-ob-<name>-ui/
  client/
    root.tsx | src/index.ts          # entry, runtime.injectUITools()
    app/ (or src/app/)
      components/                    # feature components
      common/                        # number-format, date-format, shared helpers
      hooks/ utils/ contexts/
      redux/
        store.ts
        registerListeners.ts         # RTK createListenerMiddleware
        listeners/*.ts               # side effects: fetch APIs, postMessage
        slices/*.ts                  # state slices, e.g. agGridLicenseSlice
    tests/
  server/                            # Express + Cranker, /health, PVT
  build.sh                           # install → test → lint → build → package → Nexus
```

**Common stack:**
- React 18.2 in older repos and **React 19** in newer ones (`external-orderbook-ui`, `securities-instruments-ui`). TypeScript 4.x in older repos, 5.7–5.8 in newer ones.
- **Redux Toolkit + listener middleware** for side effects (not sagas): listeners call `fetch`, dispatch results, and post messages to the shell.
- **AG Grid** (28.x, 31.x, and 32.x in the newest) for the heavy grids. The licence is distributed through a slice.
- Native `fetch`, with no axios or react-query. **Updates are polling-based** (`setInterval` refresh counters), not websockets *(inferred from code scan)*.
- `moment` for dates, plus custom `Intl.NumberFormat` utilities for numbers.
- Tests: **Jest + RTL** in older repos, **Vitest** in newer ones. ESLint 8 → 9/10 with flat config.

### 3.3 Shared design system: `evolve-react-lib`
- An in-house React component library built on the Evolve Base Assets (Rollup build, Storybook docs).
- Consumed as `@hsbc/evolve-react-lib` by the shell and the MFEs: Menu, Modal, Button, InputField, Dropdown, and so on, plus its CSS.
- Versions are aligned across repos but not pinned to the same version, a classic MFE trade-off (see §6).

### 3.4 Local development
- `evolve-local-config.json` maps routes to local ports (local discovery/proxy).
- `discovery_launcher_script.py` starts evolve-local plus a chosen set of MFEs (`SERVICE_NAMES`), so a developer only runs the apps they're working on.

### 3.5 Deployment and operations
- Each repo's `build.sh` runs install, unit tests, lint, build, then packages `dist.tar.gz` and publishes it to the artifact repository. The pipeline deploys it *(inferred: internal CI, not GitHub Actions)*.
- Each app registers with **Cranker** (a reverse-proxy router). Apps start on a dynamic port in non-dev environments and write `.vm_options` with the health URL.
- **Health endpoint** reports lifecycle states (`DEPLOYMENT_START → PVT_START → PVT_PASSED`). **PVT** (post-verification tests) run on startup through Jest (`server/pvt/`).
- Multi-region: **UK / HK / US**, with region derived from the host. Environments: dev / uat / prod.

---

## 4. Test automation pack: `dcm-ob-testautomationpack` (good story to tell)

**Problem:** with 16 independently deployed MFEs, how do you know a single deployment didn't break a user journey?

**Solution:** a deployable test service that runs **only the scenarios relevant to the service that was just deployed**.

- **Stack:** Cucumber (BDD `.feature` files) + Playwright + TypeScript, using the Page Object Model (`tests/pages/*`), step definitions (`tests/steps`), hooks (`tests/hooks/hooks.ts`), and API helpers that seed data (`tests/API/*`).
- **Service → tag mapping:** `tests/service-tags-map.json` maps a service name to Cucumber tags. The deployment key looks like `<jira>-<number>-<service-name>-<timestamp>`, and `extractServiceName()` parses the service name out of it.
- **Express server endpoints:**
  - `GET /run?key=...` forks a child process (`test-runner.js`) to run the tagged scenarios. It sends keep-alive whitespace every 15 seconds so long runs don't time out, and reports progress over IPC to an in-memory `STATE` singleton.
  - `GET /data/:key` returns the in-memory state first and falls back to Oracle (`JSON_RESPONSE`).
  - `GET /report` serves the HTML dashboard (pass/fail/total, re-run button).
  - `GET /reports/:id/report.html` returns the full Cucumber HTML report, stored as a **CLOB** in Oracle and streamed back.
- **Persistence:** `tests/Utilities/db-utilities.ts` (oracledb) inserts or updates one row per service key, holding the JSON summary and the HTML report. Results survive restarts and can be shared across instances.
- **Region:** sanity packs run in **UK only**. Requests from other regions return early with a `DONE` response and zero tests, and the stored keys always use `-uk`, so every instance reads the same results.
- **Debugging:** Playwright traces (`test-results/traces/*`, viewed with `npx playwright show-trace`), screenshots, and Cucumber JSON/HTML.

**Bug I fixed (good STAR story):** the results dashboard showed `Failed: 0, Passed: 0` after a refresh even though the data was in Oracle. The root cause was a **key mismatch**: `/run` stored results under `key-uk`, while `/data` built its key from the request host or query (`key-hk`/`key-default`). The fix was to make the region rule the same everywhere: UK only, and non-UK `/run` calls exit early.

---

## 5. Engineering patterns worth highlighting

- **Locale-aware number formatting** (`common/number-format/numberFormat.ts`):
  - Caches `Intl.NumberFormat` instances (`formatterCache`), because creating them is expensive and grids render thousands of cells.
  - The active format (separators per locale) can be switched at runtime with `setActiveNumberFormat`, and components re-render through `subscribeToNumberFormat`, a small pub/sub.
  - `formatNumber` / `parseNumber` round-trip user input. `numericFieldProps` keeps inputs consistent.
- **Side effects in RTK listeners:** components stay presentational. Listeners handle API calls, cross-MFE messages, and orchestration, which makes them testable in isolation.
- **AG Grid at scale:** row virtualisation, column state and custom views persisted per user, exports. Large order books stay responsive.
- **Entitlement-driven UI:** privileges are loaded once in the shell, menu items are filtered, and `permissionsUpdated` is broadcast when RBAC changes.
- **Security:** `helmet` headers on Express, session-cookie auth, backend calls proxied through each app's server (no CORS exposure from the browser), and iframe isolation between MFEs.
- **Incremental modernisation:** newer repos moved to React 19, TS 5.8, Vitest, and ESLint flat config while older ones still run Jest/TS 4. Each MFE can upgrade independently, which is a concrete benefit of MFEs.

---

## 6. Trade-offs and "what would you change?" (senior-level answers)

| Decision | Pros | Cons / what I'd improve |
|---|---|---|
| **iframe-based MFEs** | Strong isolation (CSS, JS, globals), independent React versions, safe incremental upgrades | Duplicate React/lib bundles, postMessage is untyped, harder deep-linking/focus/modals across frames. **Would consider:** a typed message contract package, or Module Federation for the low-risk apps |
| **postMessage with `'*'` target origin** | Simple | Security risk. Should pin `targetOrigin` and validate `event.origin` |
| **Polling instead of push** | Simple, works behind proxies | Latency and load during busy bookbuilds. **Would consider:** SSE/WebSocket for order-book deltas plus AG Grid transactions |
| **Per-repo design system versions** | Teams ship independently | Visual drift. **Fix:** Renovate bot + a version floor enforced in CI |
| **Mixed toolchains (Jest/Vitest, TS4/5)** | Gradual migration | Cognitive load. **Fix:** a shared config package and a migration playbook |
| **Post-deploy sanity per service tag** | Fast, targeted feedback | Tag map maintenance. **Fix:** derive tags from changed files (impact analysis) |

---

## 7. Likely interview questions with short answers

1. **Why micro-frontends here?** Many teams and domains (order book, allocation, reference data) with different release cadences. A single release train was a bottleneck. MFEs give independent deploys and blast-radius isolation.
2. **How do MFEs communicate?** Through the shell, as a mediator, with `postMessage` and a small set of message types (`changeMenu`, `permissionsUpdated`, ...). There's no shared global store across frames; each MFE has its own Redux store.
3. **How is shared state like the user or permissions handled?** The shell loads the session and privileges once, and MFEs either receive them by message or fetch them through their own server with the same session cookie.
4. **How do you keep a consistent look across 16 apps?** With the shared `evolve-react-lib` design system and Evolve runtime UI tools that are injected at startup.
5. **How do you handle performance with large grids?** AG Grid virtualisation, memoised cell renderers and formatters (cached `Intl.NumberFormat`), side effects moved into listeners, and debounced filters.
6. **How do you test?** Unit tests (Jest/Vitest + RTL), PVT on startup per app, and a post-deployment BDD sanity pack (Cucumber + Playwright) targeted per service, with results stored in Oracle and shown on a dashboard.
7. **How does deployment work?** `build.sh` builds the artifact, the pipeline deploys it, the app registers with Cranker, the health endpoint moves through the deployment and PVT states, and then the sanity pack is triggered.
8. **What was a hard bug?** The sanity dashboard key mismatch (§4), or cross-iframe navigation validation (`validateMissingProductCoverageForNavigation` round trip).
9. **Something you'd improve?** A typed postMessage contract library with origin validation, and push-based order-book updates.

---

## 8. One-minute architecture walkthrough script

> "The user lands on the **shell** through Cranker. The shell authenticates through the session cookie, loads the user's group privileges into Redux, and builds the entitled menu. When the user picks a module, for example the Order Book, the shell renders that MFE in an **iframe**. Each MFE is its own React app with its own Redux store and Express server, which proxies calls to the backend Java microservices. When the user finishes allocating, the MFE posts a `changeMenu` message, and the shell switches to the Allocation app and passes the deal context through. Every app is built and deployed independently. On deploy it runs PVT, and our test-automation service then runs the BDD scenarios tagged for that service and publishes a pass/fail report."
