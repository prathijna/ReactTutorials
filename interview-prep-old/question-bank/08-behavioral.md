# Behavioral — STAR Story Worksheet

Fill each one in. Keep answers to 90–120 seconds. Lead with the **result**.

> STAR: **S**ituation (1 line) → **T**ask (1 line) → **A**ction (the bulk, "I"
> for your contribution, "we" for team outcomes) → **R**esult (evidence-backed;
> quantify only when you have real measurements).

**Positioning:** 3 years of React experience, preparing for the scope expected
in roles advertised around 5 years; do not claim 5 years of experience. ₹20 LPA
is a compensation target, not a guaranteed outcome. For every story, record
`[my actual responsibility]`, `[team/others' responsibility]` and `[evidence]`.
Use a smaller genuine example rather than inventing ownership or impact.

---

## Story 1 — Hardest bug you debugged

- **Situation:**
- **Task:**
- **Action:** (how you reproduced it, tools used, hypotheses eliminated)
- **Result:** (numbers: users affected, time to fix, regression prevented)
- **Learning / what you changed systemically:**

*Possible prompts only — use one only if it happened in your work:* a memory
leak from an un-cleaned subscription, a
grid re-render storm from unstable column defs, a race condition where a stale
response overwrote fresh data, a session/auth bug across the micro-frontend
shell.

---

## Story 2 — Measurable performance improvement

- **Situation:**
- **Task:**
- **Action:**
- **Result:** `[actual before] → [actual after]`, measured using `[tool]` on
  `[device/data/network/build]`, with `[lab runs or field window/percentile]`.
  **Illustrative only, not your evidence:** "bundle 1.8 MB → 640 KB" or
  "LCP 4.1s → 1.6s". Do not repeat these as personal achievements.

Use comparable measurements (e.g. compressed transfer vs uncompressed bundle).
If no reliable baseline exists, say so; give a verified qualitative outcome and
explain how you would measure it now. Never fabricate a before/after pair.

---

## Story 3 — Disagreement with a colleague / PM

- **Situation:**
- **Task:**
- **Action:** (how you made it about data and trade-offs, not ego)
- **Result:** (what was decided, and that you committed to it either way)

---

## Story 4 — Owning something end to end

- **Situation:**
- **Task:**
- **Action:** `[stages I actually handled]` across requirements → design → build
  → test → release → monitor; `[stages owned by teammates]`.
- **Result:**

---

## Story 5 — Mentoring / raising the bar

- **Situation:**
- **Task:**
- **Action:** `[actual review, pairing, docs or testing contribution]`; informal
  peer support is valid — do not imply formal mentoring or team leadership.
- **Result:**

---

## Story 6 — A failure

- **Situation:**
- **Task:**
- **Action:** (own it plainly, no blame)
- **Result:** (what you fixed, evidence, and a guardrail that reduces recurrence
  risk — not a promise that it can never recur)

---

## Project deep-dive script (rehearse out loud, 5 minutes)

1. **What the product does** — one sentence a non-engineer understands.
2. **Your scope** — what you personally own.
3. **Architecture** — client, state, BFF, downstream, deployment model.
4. **Hardest technical problem** — and how you solved it.
5. **Trade-off you'd revisit** — shows self-awareness and seniority.

Draft — replace every bracket with verified facts; omit anything unverified:
> "I have 3 years of React experience. The product supports [actual users and
> workflow]. My contribution was [specific features/fixes and ownership boundary];
> [team/others] owned [remaining scope]. In [specific app], we used [verified
> React/state/grid stack]. The UI integrated with [verified host mechanism],
> and [verified server/services] handled [session/proxy/authorization duties].
> The hardest problem I personally worked on was [problem]. I [actual actions],
> resulting in [supported outcome and evidence]. A trade-off I'd revisit is
> [choice, alternative and reason]."

Do not merge different apps' stacks into one architecture or infer Module
Federation from an Evolve shell. Describe systems you understand separately
from systems you designed, and use only non-confidential evidence.

---

## Standard questions — one-line angles

- **Why leaving?** Growth and scope, framed positively. Never criticise people.
- **Strength?** Tie to evidence, not adjectives.
- **This role asks for 5 years — why apply?** "I have 3 years of React
  experience. My relevant evidence is [actual responsibility/results]; I am
  seeking broader scope and would like to understand your level expectations."
- **Compensation expectation?** "I'm targeting around ₹20 LPA, depending on
  scope and package structure." Clarify fixed pay, variable pay and total CTC;
  neither the target nor preparation guarantees an offer or level.
- **Weakness?** Real, with the mitigation you already run.
- **Where in 3 years?** Technical depth + leading a feature area.
- **How do you handle tight deadlines?** Scope negotiation, explicit trade-off
  list, flag early, never silently ship untested code.
- **How do you review code?** Correctness → tests → readability → performance,
  nits marked as nits, questions over commands.
- **How do you keep up?** Name specific sources and one thing you learned recently.

---

## Questions to ask them (pick 3)

1. How is frontend work split — feature teams or a platform/product split?
2. What does the release process look like, and how often do you ship?
3. How much appetite is there for paying down tech debt?
4. What's the testing culture — who writes E2E, and is it trusted?
5. How do design and engineering hand off work?
6. What would success look like for me at 6 months?
7. What's the biggest frontend challenge the team is facing right now?
