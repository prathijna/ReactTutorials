# Interview preparation in 9 stages

Each stage maps to a real interview round. Stages build on each other: you can't explain
React rendering (stage 7) without the event loop (stage 1–3), and you can't design a
large system (stage 8) without knowing how components, state and networking behave.

```mermaid
flowchart LR
  S1[1. URL to pixels] --> S2[2. JS trivia and polyfills]
  S2 --> S3[3. Async implementations]
  S3 --> S4[4. Coding questions]
  S4 --> S5[5. Component LLD]
  S5 --> S6[6. Optimized components]
  S6 --> S7[7. State and frameworks]
  S7 --> G{{Readiness gate<br/>start applying}}
  G --> S8[8. HLD of large systems]
  S8 --> S9[9. Senior decisions and deployment]
  S9 -. keep revising .-> S1
```

| Stage | Interview round it prepares you for | Page | Core material already in this kit |
|---|---|---|---|
| 1 | Browser/web fundamentals, "what happens when…" | [Stage 1](stage-1-url-to-pixels.md) | Notes [01](../notes/01-how-the-web-works.md), [02](../notes/02-browser-internals-and-rendering.md) |
| 2 | JavaScript fundamentals round, polyfill round | [Stage 2](stage-2-js-trivia-and-polyfills.md) | Notes 03, 05–08, 10, 11; [drills](../drills/polyfills.js) |
| 3 | Async/promise implementation round | [Stage 3](stage-3-async-implementations.md) | Notes [04](../notes/04-event-loop-and-scheduling.md), [09](../notes/09-async-javascript.md) |
| 4 | DSA / problem-solving round | [Stage 4](stage-4-coding-questions.md) | New patterns + frontend-flavored problems |
| 5 | Machine coding / component LLD | [Stage 5](stage-5-component-lld.md) | Notes 12, 15; [machine-coding](../machine-coding/README.md) |
| 6 | Advanced machine coding, performance follow-ups | [Stage 6](stage-6-optimized-components.md) | Infinite scroll starter; new virtualization and DnD |
| 7 | React / framework / state round | [Stage 7](stage-7-state-and-frameworks.md) | Notes 14–16; [React](../question-bank/03-react.md) and [state](../question-bank/04-state-and-data.md) banks |
| 8 | Frontend system design (HLD) | [Stage 8](stage-8-system-design-hld.md) | Notes 17–19; [system design bank](../question-bank/07-system-design.md) |
| 9 | Hiring manager / senior / bar-raiser round | [Stage 9](stage-9-senior-decisions-and-deployment.md) | Notes 18–20; [behavioral](../question-bank/08-behavioral.md) |

## How every stage page is organized

1. **What the round tests** — what interviewers actually score.
2. **Learning ladder** — Level 0 (absolute basics) → Level 3/4 (advanced), with links.
3. **New material** for that stage (explanations, code, worked examples).
4. **Practice set** — graded exercises, easiest first.
5. **Common mistakes** — what loses points.
6. **Exit gate** — a checklist you must pass before moving to the next stage.

## Rules that make this work

- **Gate, don't calendar.** Move on when the exit gate passes, not when a date arrives.
- **Produce, don't just read.** Every stage ends with things you *write*, *build* or
  *explain aloud* without notes.
- **Spaced revision.** Start every session with a short recall warm-up from earlier
  stages (practice dashboard cards, two old output puzzles, one old polyfill from memory).
- **Explain like the interview.** Talk while you code. Record yourself once per stage
  and listen back.
- **Log weak spots** in the tracker in [PLAN.md](../PLAN.md); revisit them first next session.

### A study session loop

```
1. Warm-up recall (earlier stages)         → practice dashboard / 2 old questions
2. Learn one ladder rung (current stage)   → read the linked note section
3. Implement or answer from memory         → code it / say it without looking
4. Check against the reference             → note every gap
5. Teach it back in 60 seconds             → if you stumble, it goes in the weak-spot log
```

## Readiness gate — start applying after stage 7

Apply when **all** of these are true (details in [Stage 7 §9](stage-7-state-and-frameworks.md#9-readiness-gate--start-applying)):

- [ ] Stage 1–7 exit gates passed.
- [ ] Two full mock interviews (one JS/async, one machine coding) passed by your own rubric or a peer.
- [ ] Resume bullets each backed by a project story you can defend for 5 minutes.
- [ ] Six STAR stories written ([behavioral bank](../question-bank/08-behavioral.md)).
- [ ] "Tell me about yourself" in two minutes, rehearsed.

Continue stages 8 and 9 while interviewing — system design and senior rounds usually
come later in the loop, and real interviews will show you what to sharpen.

## Progress tracker

| Stage | Ladder done | Practice set done | Exit gate passed | Revisit notes |
|---|---|---|---|---|
| 1 URL to pixels | ☐ | ☐ | ☐ | |
| 2 JS trivia + polyfills | ☐ | ☐ | ☐ | |
| 3 Async implementations | ☐ | ☐ | ☐ | |
| 4 Coding questions | ☐ | ☐ | ☐ | |
| 5 Component LLD | ☐ | ☐ | ☐ | |
| 6 Optimized components | ☐ | ☐ | ☐ | |
| 7 State + frameworks | ☐ | ☐ | ☐ | |
| **Apply** | | | ☐ | |
| 8 HLD | ☐ | ☐ | ☐ | |
| 9 Senior + deployment | ☐ | ☐ | ☐ | |
