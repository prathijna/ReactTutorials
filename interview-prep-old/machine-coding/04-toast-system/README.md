# 04 — Toast system (60-minute core)

**First slice:** show and dismiss one toast. Then expose the API via context and
add timers. The [starter](Toast.starter.tsx) intentionally throws from unfinished
methods. Mount its Demo inside ToastProvider in an existing sandbox.

## Core

- `useToast()` is for React components/custom hooks beneath the provider, **not
  arbitrary code anywhere**. Expose show/success/error/dismiss/dismissAll.
- Show returns a unique ID. Stack success/error/info/warning toasts with stable keys.
- Default duration is 4000 ms; errors default to sticky (`duration: 0`). State
  an explicit override policy for show calls; reject or clamp negative durations.
- Provide labelled native dismiss buttons. Dismiss and dismissAll clear their
  timers; clearing state alone is not timer cleanup. Dismissing twice is harmless.
- Clean up every timer on provider unmount and handle StrictMode replay correctly.
- Announce ordinary messages politely and urgent errors assertively. Prefer
  separate initially mounted status/alert regions; avoid nesting live regions
  that announce the same message twice. Do not auto-focus arriving toasts.
- Keep API identity stable where practical; use functional state updates so callbacks
  don't capture stale lists. Context stability reduces context-triggered rerenders,
  but does not guarantee consumers never render for other reasons.

## Stretch

- Cap at three visible and queue the rest. Start each timer **when visible**, not
  on enqueue; promote exactly once after dismissal. Clear both queue and timers.
- Portal to an existing DOM host/body. Portals change DOM placement, not React
  context/event ancestry; consider client-only rendering and host cleanup.
- Pause/resume with remaining time and a monotonic clock. Hover **or** focus pauses;
  resume only when neither applies. Sticky toasts never acquire dismiss timers.
- Separate API and list contexts, animations, Undo, placement, or promise toasts.

## Acceptance checks / final notes

- [ ] Success expires at 4 s; error persists; manual dismiss cancels its timer.
- [ ] dismissAll and unmount leave no active timers or later state updates.
- [ ] Rapid calls have unique IDs; dismissing one never removes another.
- [ ] Dismiss controls are keyboard reachable and announcements are not duplicated.
- [ ] Stretch: ten toasts show three and queue seven; queued timers have not started.
- [ ] Stretch: hover then focus then mouse-leave remains paused until focus leaves.

Time-based tests should use a fake clock; accessibility announcements still need
manual checks with the target browser/screen reader. For longer/critical content,
discuss persistent notification history and pause behavior rather than calling
the timed core a fully accessible production notification system.