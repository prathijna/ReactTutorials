# Stage 9 — Senior-level decision making and deployment

**Goal:** show that you can make and communicate sound technical decisions under
ambiguity, lead changes across a codebase and teams, ship safely, and own reliability —
the signals hiring managers and bar-raisers look for in senior frontend roles.

Prerequisites: stages 1–8 (you need the technical depth to justify decisions).
Core reading: [notes 18 — micro-frontends](../notes/18-monolith-and-micro-frontends.md),
[notes 19 — build, deploy and scale](../notes/19-build-deploy-and-scale.md),
[notes 20 — security, a11y](../notes/20-extras-and-rapid-fire.md),
[question-bank/08-behavioral.md](../question-bank/08-behavioral.md).

## 1. What senior rounds test

| Dimension | Mid-level answer | Senior answer |
|---|---|---|
| Scope | "I built the feature" | "I identified the problem, aligned teams, and changed how we build features" |
| Ambiguity | Waits for a clear spec | Turns a vague goal into options, a recommendation and a plan |
| Trade-offs | Picks the popular tool | Compares options against weighted criteria, including cost and reversibility |
| Quality | Writes tests | Sets standards, automates gates, measures outcomes |
| Reliability | Fixes bugs | Owns SLOs, leads incidents, prevents recurrence |
| Influence | Persuades by opinion | Persuades with data, RFCs, prototypes; disagrees and commits |
| People | Helps when asked | Mentors, reviews thoughtfully, raises the team's bar |
| Business | Talks about code | Connects work to users, revenue, risk and cost |

## 2. Learning ladder

| Level | Skill | Do |
|---|---|---|
| 0 | Explain *why* behind your own past decisions | Write 3 decisions from your projects: context, options, choice, result |
| 1 | Decision frameworks: criteria, reversibility, risk | §3 |
| 2 | Writing decisions: ADRs, RFCs | §3.3 — write one ADR for a real decision |
| 3 | Delivery: CI/CD, release strategies, feature flags, compatibility | §5 |
| 4 | Reliability: SLOs, monitoring, incidents, postmortems | §6 |
| 5 | Leading change: migrations, standards, platform work | §4 |
| 6 | Influence and people: alignment, mentoring, communication | §7 |
| 7 | Interview delivery: structured answers with impact | §8–§9 |

## 3. Making decisions

### 3.1 The decision routine

1. **Problem and goal** — what hurts, for whom, and how will we measure success?
2. **Constraints** — deadline, team skills, budget, compliance, existing systems.
3. **Options** — at least three, including "do nothing" and "small fix".
4. **Criteria with weights** — e.g. user impact, delivery risk, maintenance cost,
   performance, team familiarity, exit cost.
5. **Reversibility** — a **two-way door** (easy to undo) can be decided fast by a small
   group; a **one-way door** (hard to undo: data model, public API, framework) deserves
   prototypes, wider review and more time.
6. **Risks and mitigations** — what could go wrong, how you'd detect it, how you'd back out.
7. **Decide, document, communicate** — ADR/RFC, who's affected, rollout plan.
8. **Review** — check the success metric later; revisit if assumptions change.

### 3.2 Decision matrix example — "Move our React SPA to a framework with SSR?"

Context: a public catalog with poor SEO and LCP 4.2 s on mobile; logged-in dashboard is fine.

| Criterion (weight) | Keep SPA, optimize (A) | Prerender public pages only (B) | Migrate to Next.js incrementally (C) |
|---|---|---|---|
| SEO / LCP improvement (5) | 2 | 4 | 5 |
| Delivery risk (4) | 5 | 4 | 2 |
| Team familiarity (3) | 5 | 4 | 2 |
| Ongoing ops cost (2) | 5 | 4 | 2 |
| Future flexibility (2) | 2 | 3 | 5 |
| **Weighted total** | **59** | **62** | **53** |

Show the arithmetic: A = 2·5 + 5·4 + 5·3 + 5·2 + 2·2 = 59;
B = 4·5 + 4·4 + 4·3 + 4·2 + 3·2 = 62; C = 5·5 + 2·4 + 2·3 + 2·2 + 5·2 = 53.

Recommendation: **B now** (prerender/SSR only the public catalog routes, measure LCP and
organic traffic for a quarter), with **C** as a follow-up if dynamic personalization on
public pages becomes a requirement. The matrix doesn't decide for you — it makes your
reasoning visible and debatable.

### 3.3 Architecture Decision Record (ADR) template

```markdown
# ADR-012: Use TanStack Query for server state

- Status: Accepted (2026-03-04)
- Deciders: web platform team, catalog and checkout leads

## Context
Server data lives in Redux slices with hand-written loading flags; we have duplicated
requests, stale data after mutations and ~2,000 lines of fetch boilerplate.

## Options
1. Keep Redux slices (status quo)
2. RTK Query (stays in Redux)
3. TanStack Query

## Decision
TanStack Query for server state; Redux Toolkit remains for client-only state.

## Consequences
+ Caching, dedupe, invalidation, retries out of the box; ~40% less data code expected
- Two state tools to learn; migration effort per feature
Rollout: new features first, migrate checkout behind a flag, measure request count.

## Review
Revisit after two feature migrations; success = fewer duplicate requests, no stale-cart bugs.
```

### 3.4 Recurring senior decisions — how to reason

| Decision | Key questions |
|---|---|
| Build vs buy (library/SaaS) | Is it core to our differentiation? Total cost (license + integration + maintenance)? Exit cost? Security/compliance? |
| Adopting a library | Maintenance activity, license, bundle size, TypeScript support, a11y, SSR support, API stability, community, security history, how hard to remove |
| SPA vs SSR framework | SEO needs, LCP targets, personalization, server cost, team skills (§3.2) |
| Monolith vs micro-frontends | Number of teams, release coupling pain, domain boundaries; modular monolith first ([notes 18 §1–§2](../notes/18-monolith-and-micro-frontends.md#1-the-spectrum)) |
| Monorepo vs polyrepo | Shared code and atomic changes vs independent ownership; tooling (Nx/Turborepo) maturity |
| Rewrite vs refactor | Almost always incremental refactor (strangler fig); rewrite only when the platform is dead and the scope is small |
| Tech debt vs features | Quantify the cost of debt (incidents, lead time, onboarding); attach debt work to features; reserve a fixed share of capacity |
| Testing strategy | Risk-based: what breaks most and costs most when broken? Pyramid vs trophy; flaky test policy |
| Performance budgets | Which metric (LCP/INP/JS KB), per route, enforced in CI, owned by whom |

## 4. Leading migrations and standards

### 4.1 Migration playbook

1. **Inventory and baseline** — what exists, usage counts, current metrics (build time,
   bundle size, error rate).
2. **Target and success criteria** — what "done" means, measurable.
3. **Incremental path** — both old and new must coexist; never a big-bang switch.
4. **Automation** — codemods, lint rules that block new usage of the old way.
5. **Compatibility layer** — adapters so migrated and unmigrated code interoperate.
6. **Pilot** — migrate one representative area, learn, adjust the guide.
7. **Rollout** — by team/feature with feature flags; track progress publicly.
8. **Rollback plan** — every step reversible.
9. **Communicate** — RFC, migration guide, office hours, progress dashboard.
10. **Finish** — remove the old path and the compatibility layer; celebrate and document.

### 4.2 Example — JavaScript → TypeScript in a large app

| Step | Action |
|---|---|
| 1 | Add `tsconfig` with `allowJs`, `checkJs: false`, `strict: true` for new `.ts` files only |
| 2 | CI rule: new files must be `.ts/.tsx`; type-check in CI (`tsc --noEmit`) |
| 3 | Type the **boundaries** first: API client and DTOs, shared utils, design-system props |
| 4 | Convert leaf modules upward (fewest dependents first); use codemods for mechanical changes |
| 5 | Track `any` count and `@ts-expect-error` count as metrics; ban new `any` via lint |
| 6 | Turn on stricter flags per folder as they're converted |
| 7 | Done when `allowJs` is removed and the `any` budget is near zero |

### 4.3 Other migrations to be ready to discuss

- CRA/webpack → Vite (build speed; env variable and plugin differences; test runner swap).
- Class components → hooks (only where touched; keep error boundaries as classes).
- Hand-written Redux data fetching → TanStack Query/RTK Query (§3.3 ADR).
- Pages Router → App Router / Server Components (route by route; caching semantics change).
- Monolith → micro-frontends with the strangler fig pattern ([notes 18](../notes/18-monolith-and-micro-frontends.md)).
- Legacy CSS → design-system tokens (lint rules against raw colors; visual regression tests).

### 4.4 Setting standards across teams

- Shared ESLint/TS/Prettier configs as versioned packages.
- Design system with documented components and accessibility guarantees.
- "Golden path" templates for new apps/features.
- Automated gates: bundle budgets, a11y checks, coverage on changed lines, dependency audit.
- Lightweight RFC process for cross-team changes; ADRs for decisions.
- Measure adoption and outcomes, not just publish guidelines.

## 5. Deployment and release engineering (senior depth)

Basics are in [notes 19 §2–§4](../notes/19-build-deploy-and-scale.md#2-cicd-pipeline). Senior
interviews probe **safety, compatibility and speed**.

### 5.1 Principles

| Principle | Practice |
|---|---|
| Build once, deploy many | One immutable artifact promoted dev → staging → prod; runtime config per environment |
| Small, frequent releases | Smaller blast radius, easier rollback, faster feedback |
| Decouple deploy from release | Feature flags: code ships dark, release is a config change |
| Progressive delivery | Canary by percentage/region/internal users; automatic rollback on error/vitals regression |
| Everything reversible | Previous artifact always deployable in minutes; schema/API changes backward compatible |
| Observability before rollout | Dashboards and alerts exist for the change before it reaches users |

### 5.2 Backward compatibility — expand and contract

Frontend and backend deploy independently, and users keep old tabs open. Every change
must work with **both** old and new counterparts during the transition.

```mermaid
sequenceDiagram
  participant BE as Backend
  participant FE as Frontend
  Note over BE: 1. EXPAND: add new field/endpoint, keep the old one
  BE->>BE: deploy (old and new clients both work)
  Note over FE: 2. MIGRATE: frontend starts using the new field
  FE->>FE: deploy (behind a flag if risky)
  Note over BE,FE: 3. WAIT: old tabs/app versions drain; monitor old-field usage
  Note over BE: 4. CONTRACT: remove the old field/endpoint
  BE->>BE: deploy
```

Also handle **version skew in the browser**: keep previous chunks on the CDN, reload on
chunk-load errors, and optionally prompt "new version available"
([notes 19 §4](../notes/19-build-deploy-and-scale.md#4-release-strategies)).

### 5.3 Feature flag hygiene

- Every flag has an **owner**, a **purpose** (release, experiment, kill switch,
  permission) and an **expiry date**.
- Release flags are removed within weeks of full rollout; stale flags are tech debt and
  a source of untested combinations.
- Evaluate flags server-side or at the edge where possible to avoid UI flicker.
- Kill switches for risky dependencies (third-party widgets, new real-time features).

### 5.4 Measuring delivery — DORA metrics

| Metric | Meaning |
|---|---|
| Deployment frequency | How often you ship to production |
| Lead time for changes | Commit → running in production |
| Change failure rate | % of deployments causing incidents/rollbacks |
| Time to restore service | How fast you recover from a failure |

Use them to argue for investments: "Lead time is 9 days because of a manual QA gate; with
preview environments and E2E smoke tests we can cut it to 2 days."

### 5.5 Release process for many teams (common design question)

- Trunk-based development with short-lived branches; required checks on PRs.
- Preview deployment per PR; automated E2E smoke on preview.
- Merge → staging automatically → production canary (internal users, then 5 %, 25 %, 100 %).
- Automated rollback when error rate or vitals regress beyond thresholds.
- For micro-frontends: independent pipelines, versioned CDN paths, manifest-based
  activation and instant rollback ([notes 18 §8](../notes/18-monolith-and-micro-frontends.md#8-build-and-deploy-pipeline)).
- Release notes generated from conventional commits; change calendar for high-risk periods.

## 6. Reliability and incidents

### 6.1 Frontend SLIs and SLOs

| SLI (what you measure) | Example SLO (target) |
|---|---|
| Crash-free / JS-error-free sessions | ≥ 99.5 % over 28 days |
| p75 LCP on key routes (real users) | ≤ 2.5 s |
| p75 INP | ≤ 200 ms |
| Successful critical journey (checkout) | ≥ 99.9 % of attempts reach confirmation or a handled error |
| API error rate seen by the client | ≤ 0.5 % |

An **error budget** is the allowed failure (100 % − SLO). Burning it fast → freeze risky
releases and prioritize reliability work. It turns "quality vs speed" debates into data.

### 6.2 Incident handling

```mermaid
flowchart LR
  D[Detect<br/>alert, user report] --> T[Triage<br/>severity, incident lead]
  T --> M[Mitigate first<br/>rollback, flag off, scale]
  M --> C[Communicate<br/>status updates on a cadence]
  C --> R[Resolve<br/>root cause fix]
  R --> P[Blameless postmortem<br/>timeline, causes, actions]
  P --> F[Follow-up actions<br/>owners and dates]
```

- **Mitigate before you investigate**: rolling back or switching a flag off beats a
  perfect diagnosis while users suffer.
- Postmortems are **blameless**: focus on how the system allowed the failure (missing
  test, missing alert, risky process), not who made the mistake.
- Good action items are specific and owned: "Add contract test for `price` field (owner,
  date)", not "be more careful".

## 7. Influence, communication and people

| Situation | What good looks like |
|---|---|
| Proposing a big change | Write an RFC: problem, goals/non-goals, options, recommendation, rollout, risks; invite critique early |
| Disagreement with an architect/PM | Understand their constraints; bring data or a prototype; propose an experiment; if overruled, **disagree and commit** and document the risk |
| Estimating | Break into thin vertical slices; estimate ranges; flag unknowns; do risky spikes first |
| Saying no | "We can do X by the date if we drop Y, or do both by a later date. Which matters more?" |
| Talking to non-engineers | Lead with user/business impact, then cost and risk; avoid jargon |
| Mentoring | Pairing, thoughtful code review (explain the why), stretch tasks with support, give credit publicly |
| Raising the bar | Templates, checklists, automation, brown-bag sessions, examples in the codebase |

### Code review as a senior

- Review for correctness, readability, tests, accessibility, security and performance —
  in that order of importance for most changes.
- Separate **blocking** issues from **suggestions** (prefix "nit:").
- Approve fast when it's good enough; perfection blocks delivery.
- Turn repeated comments into lint rules or docs.

## 8. Interview questions and answer frameworks

Use **STAR + D** — Situation, Task, Action (including the **D**ecision: options, criteria,
why), Result (with numbers), plus what you learned or would do differently.

| Question | Structure / must-include |
|---|---|
| "Tell me about a significant technical decision you made." | Context, options considered, criteria, decision, rollout, measured result, what you'd change |
| "Describe a decision you'd reverse." | Honest mistake, how you detected it, how you mitigated, what process changed |
| "How would you migrate our app from X to Y?" | §4.1 playbook adapted to their context; ask about team size and constraints first |
| "Your release caused a production incident." | Mitigation first, communication, root cause, blameless postmortem, prevention |
| "How do you balance tech debt and features?" | Quantify debt cost, attach to features, capacity share, show an example |
| "You disagree with your architect." | Understand → data/prototype → escalate respectfully if needed → disagree and commit |
| "How would you set frontend standards for five teams?" | §4.4; adoption via tooling, not documents |
| "Bundle size grew 40% this quarter. What do you do?" | Measure (analyzer), find causes, quick wins, budgets in CI, ownership, prevent recurrence |
| "How do you evaluate a new library?" | §3.4 checklist; prototype; exit cost |
| "Design the release process for ten teams." | §5.5 |
| "When would you NOT use micro-frontends?" | Small team, single domain, no release-coupling pain; overhead and consistency costs |
| "How do you measure the success of a frontend platform?" | Adoption, lead time, build time, incident rate, Core Web Vitals, developer satisfaction |
| "How do you onboard and grow junior engineers?" | Concrete example: plan, pairing, feedback cadence, outcome |
| "Tell me about a time you influenced without authority." | RFC/prototype/data, coalition building, outcome |

### Sample answer outline — "Tell me about a significant technical decision"

> **Situation:** our product listing pages had LCP around 4 s on mobile and organic
> traffic was falling. **Task:** I was asked to propose a fix within a quarter.
> **Action/Decision:** I measured with RUM and found render-blocking JS and client-only
> rendering were the main causes. I compared three options — optimizing the SPA,
> prerendering only public routes, and a full framework migration — on SEO impact,
> delivery risk, team familiarity and ops cost. I recommended prerendering the public
> routes first because it gave most of the benefit with low risk, wrote an ADR, and
> rolled it out behind a flag to 10 % of traffic with LCP and error dashboards.
> **Result:** p75 LCP went from ~4.1 s to ~2.2 s and organic sessions recovered within
> two months; the dashboard work stayed a SPA. **Learning:** I'd involve SEO and
> marketing earlier — they had data that would have sped up the decision.

Replace with your real numbers; never invent results in an interview — use honest
estimates and say they're approximate.

## 9. Practice set

1. Write three ADRs for decisions from your own projects (one you'd reverse).
2. Build a weighted decision matrix for "state management for our new app" and defend it.
3. Write a one-page RFC for introducing a design system or a performance budget.
4. Write a migration plan for JS → TS or webpack → Vite for a 200k-line app.
5. Draw the expand/contract sequence for renaming an API field used by the frontend.
6. Design a release process for ten teams with canary and automatic rollback.
7. Define four frontend SLIs/SLOs for your current product and how you'd measure them.
8. Write a blameless postmortem for a (real or invented) incident: timeline, causes, actions.
9. Prepare STAR+D answers for every question in §8; record two and listen back.
10. Mock "hiring manager" round with a peer: 45 minutes, behavioral + one decision deep dive.

## 10. Common mistakes that lose points

- Describing what the team did without your own decisions and actions.
- No numbers — "it was faster" instead of "p75 LCP 4.1 s → 2.2 s".
- One option presented; no alternatives or trade-offs.
- Big-bang rewrites or migrations without rollback plans.
- Blaming people in incident stories.
- Treating deployment as "we merge and it goes live" — no flags, canaries, compatibility or rollback.
- Ignoring cost, team skills or business impact in technical decisions.
- Claiming results you can't defend in follow-up questions.

## 11. Exit gate — you're ready for senior loops when all are true

- [ ] I can tell three decision stories with options, criteria, numbers and learnings.
- [ ] I have one ADR and one RFC I wrote (practice or real) that I can walk through.
- [ ] I can explain expand/contract, canary releases, feature-flag hygiene and DORA metrics.
- [ ] I can run an incident story from detection to postmortem actions.
- [ ] I can present a migration plan with incremental steps, metrics and rollback.
- [ ] Every §8 question has a prepared STAR+D outline.
- [ ] One mock hiring-manager round completed with feedback addressed.

Previous: [Stage 8](stage-8-system-design-hld.md) · Back to [all stages](README.md)
