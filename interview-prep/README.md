# React Frontend Interview Prep Kit — 3 YOE, Mid-level Scope

## Start here (reviewed September 2026)

- [Final interview revision guide](FINAL-REVISION.md): basics, commonly tested questions, coding patterns, project defence, last-day checklist and readiness gates.
- [9-stage interview roadmap](stages/README.md): URL to pixels → JS trivia and polyfills → async implementations → coding questions → component LLD → optimized components → state and frameworks (apply here) → HLD → senior decisions and deployment. Each stage has a learning ladder, practice set and exit gate.
- [Frontend engineering notes](notes/README.md): 20 ordered pages from how the web, browser and JS engine work, through the event loop and the language, to DOM/device APIs, React internals, architecture, SPA/MPA, backend communication, micro-frontends and scaling.
- [Interview experiences](interview-experiences/README.md): 176 questions other candidates were actually asked, split into JavaScript, HTML and CSS, React, web and production, coding, project and [system design](interview-experiences/system-design/README.md), with repeat counts, spoken answers, tested examples and tricky follow-ups. Revisit the day before each interview.
- [Offline practice dashboard](practice/index.html): searchable recall cards, answer reveal, self-ratings, saved progress, progress export and a timed mock mode. Open in a browser; no install, account or network needed.
- [Study plan](PLAN.md): realistic daily workload and a four-week sequence.
- [Coding exercises and rubric](machine-coding/README.md): intentionally unfinished starters; core scope is separated from stretch goals.
- [Running and checking drills](drills/run-drills.md): starter smoke checks versus reference regression tests.

**Verdict:** this is a substantial preparation base, not a guarantee of an offer or exhaustive coverage of every company's interviews. Passing the readiness gates matters more than reading every page. ₹20 LPA is a target, not a promised outcome; distinguish fixed salary from total CTC and prepare for the actual job description.

**Accuracy review:** corrected React effect/batching/version claims, CSS and security shortcuts, TypeScript guard/selector explanations, misleading output predictions, reference utility edge cases and autocomplete retry/race handling. Reference code has scoped educational contracts, not a claim of complete native polyfill equivalence. Most React starters remain exercises, not finished applications.

No live salary survey or company-specific question-frequency data was used. “Commonly tested” denotes a preparation priority, not a verified ranking.

A self-contained prep kit: question bank with answers, coding drills, and timed
machine-coding starters.

## Layout

```
interview-prep/
├── README.md                 <- you are here
├── PLAN.md                   <- 4-week schedule + daily ritual + tracker
├── stages/                   <- 9 interview stages with ladders, practice sets and exit gates
├── notes/                    <- 20 ordered concept pages: browser → language → apps → scale
├── interview-experiences/    <- real interview questions: repeat counts, answers, tested examples
│   └── system-design/        <- how to answer a design round, worked designs, architecture questions
├── question-bank/
│   ├── 01-javascript.md
│   ├── 02-typescript.md
│   ├── 03-react.md
│   ├── 04-state-and-data.md
│   ├── 05-web-perf-security-a11y.md
│   ├── 06-testing.md
│   ├── 07-system-design.md
│   └── 08-behavioral.md
├── drills/
│   ├── polyfills.js          <- write the implementations here
│   ├── polyfills.solutions.js
│   ├── output-prediction.md  <- "what does this log?" drills
│   └── run-drills.md         <- how to execute quickly
└── machine-coding/
    ├── README.md             <- rules, rubric, time-boxing
    ├── 01-autocomplete/
    ├── 02-infinite-scroll/
    ├── 03-file-tree/
    ├── 04-toast-system/
    └── 05-use-fetch-hook/
```

## How to use it

1. Read `PLAN.md`, put the 4 week-blocks in your calendar.
2. Each day: 1 output-prediction drill + 1 JS utility OR 1 DSA problem (alternate days) + 30–60 min build; use the two-hour schedule in `PLAN.md`.
3. For the question bank — **cover the answer, say it out loud, then check.**
   Reading passively is the #1 prep failure mode.
4. Machine coding: set a real timer. Stop when it rings. Review against the rubric.

## Running the machine-coding starters

These are React/TypeScript exercises, not framework-agnostic files. Some import adjacent helpers; copy the whole exercise folder and preserve its relative imports. Fastest paths:

**Option A — StackBlitz / CodeSandbox (recommended, zero setup)**
Create a `react-ts` sandbox, paste the file in, run.

**Option B — local Vite scratch app (one-time setup)**

```powershell
cd c:\Users\45341849\Pplus_Repos\interview-prep
npm create vite@latest playground -- --template react-ts
cd playground
npm install
npm run dev
```

Then copy a starter into `playground/src/App.tsx` and iterate.

**Option C — run drills only (no React)**

```powershell
cd c:\Users\45341849\Pplus_Repos\interview-prep\drills
node polyfills.js
```

## Your positioning (adapt to verified experience)

> "I have 3 years of frontend development experience, primarily in React. My recent work involved [actual product and feature scope]. I personally implemented [specific contribution], using [tools I actually used]. One challenging problem was [example]; I investigated it using [method] and verified the result through [evidence]. I am looking for broader end-to-end ownership."

Apply to five-year-level roles where the requirements fit, but do not claim five years, invent performance metrics, or present team architecture as personal implementation. Explain what you built versus integrated versus only understand. Remove confidential client details and use synthetic data in practice tools.
