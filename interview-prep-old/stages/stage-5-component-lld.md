# Stage 5 — Component LLD (low-level design) in vanilla JS or React

**Goal:** given "build component X" in 45–90 minutes, clarify requirements, design a
clean API and state model, build a working accessible first version, handle edge cases,
and explain trade-offs — in either vanilla JS or React.

Prerequisites: stages 1–3. Core reading: [notes 12 — DOM and vanilla components](../notes/12-dom-events-and-vanilla-components.md),
[notes 14 — vanilla to React](../notes/14-from-vanilla-to-react.md),
[notes 15 — patterns](../notes/15-architecture-patterns-and-state.md#4-component-patterns).
Exercises: [machine-coding/](../machine-coding/README.md).

## 1. What this round tests

| Area | Evidence the interviewer wants |
|---|---|
| Requirements | You asked about scope, data, interactions, a11y, edge cases before coding |
| API design | Props/events that are easy to use, consistent and extensible |
| State design | Minimal state, derived values derived, invalid states impossible |
| Working software | A first slice works early; features added incrementally |
| Accessibility | Semantic elements, keyboard support, ARIA used correctly |
| Robustness | Loading/empty/error states, cleanup, rapid input, long content |
| Communication | Explains decisions, names known gaps when time ends |

## 2. The LLD routine (use it for every component)

| Step | Output | Typical questions to ask |
|---|---|---|
| 1. Requirements | Bullet list of in-scope / out-of-scope | Single or multi-select? Controlled? Mobile? Keyboard? Max items? Async data? |
| 2. API first | Usage example before implementation | What props/attributes? What events/callbacks? Defaults? |
| 3. State model | List of state + who owns it + derived values | What is source of truth? Can it be derived? URL or local? |
| 4. Structure | Component tree / DOM structure with semantic elements | Which native elements give behavior for free? |
| 5. First slice | Static markup + core interaction working | — |
| 6. Interactions + a11y | Keyboard map, focus management, ARIA | Which WAI-ARIA pattern applies? |
| 7. Edge cases | Empty, loading, error, long text, rapid clicks, unmount | — |
| 8. Polish + trade-offs | Styling hooks, tests, perf notes, what you'd do next | — |

Write the **API usage first**. It forces clarity and gives the interviewer something to
react to:

```jsx
<Rating value={rating} onChange={setRating} max={5} label="Rate this product" />
```

## 3. Learning ladder

| Level | Skill | Practice |
|---|---|---|
| 0 | Semantic HTML + CSS layout (flex/grid), forms, buttons vs links | Build static markup for a card, form, nav |
| 1 | Vanilla state → render → events (delegation), cleanup | [notes 12 §7](../notes/12-dom-events-and-vanilla-components.md#7-a-component-in-vanilla-js-state--render--events), star rating below |
| 2 | React fundamentals: props, state, lists with keys, controlled inputs, effects with cleanup | Counter, todo, accordion |
| 3 | Component API design: controlled/uncontrolled, composition, compound components, headless hooks | §4 below, Tabs worked example |
| 4 | Accessibility patterns: dialog, tabs, combobox, menu, listbox, roving focus | Modal + Tabs worked examples, [autocomplete](../machine-coding/01-autocomplete/README.md) |
| 5 | Production concerns: async states, cancellation, tests, theming, i18n, performance | [toast](../machine-coding/04-toast-system/README.md), [useFetch](../machine-coding/05-use-fetch-hook/README.md), RTL tests |

## 4. Component API design principles

| Principle | Good | Avoid |
|---|---|---|
| Familiar names | `value`, `defaultValue`, `onChange`, `disabled`, `children` | `val`, `handleIt`, `isDisabledFlag` |
| Controlled + uncontrolled | Support both like native inputs | Forcing every parent to hold state |
| Composition over configuration | `<Card><Card.Header/>…</Card>`, `children`, render slots | 25 boolean props (`showHeader`, `headerBold`…) |
| Pass-through | Spread remaining props/`className` onto the root, forward `ref` | Swallowing `aria-*`, `data-*`, `id` |
| Accessible by default | Requires `label`/`aria-label` in the type | Leaving names optional and forgotten |
| Typed contracts | Discriminated unions for variants | `any` props |
| Events describe intent | `onValueChange(value)`, `onOpenChange(open)` | Leaking DOM events when a value is what callers need |

### Controlled and uncontrolled with one hook

```tsx
function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T;
  defaultValue: T;
  onChange?: (next: T) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : internal;

  const setValue = useCallback(
    (next: T) => {
      if (!isControlled) setInternal(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  return [current, setValue] as const;
}
```

### Headless: behavior in a hook, markup by the caller

```tsx
function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  const id = useId();
  return {
    open,
    toggle: () => setOpen(o => !o),
    buttonProps: { 'aria-expanded': open, 'aria-controls': id, onClick: () => setOpen(o => !o) },
    panelProps: { id, hidden: !open },
  };
}

function FaqItem({ question, answer }) {
  const { buttonProps, panelProps } = useDisclosure();
  return (
    <div>
      <h3><button type="button" {...buttonProps}>{question}</button></h3>
      <div {...panelProps}>{answer}</div>
    </div>
  );
}
```

## 5. Vanilla component example — accessible star rating

Use **native radio inputs**: they already give keyboard arrows, focus, form submission
and screen-reader semantics. Style the labels as stars.

```css
.visually-hidden {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.star-rating label { font-size: 1.75rem; color: #bbb; cursor: pointer; }
.star-rating label.filled { color: goldenrod; }
.star-rating input:focus-visible + label { outline: 2px solid #1a73e8; outline-offset: 2px; }
```

```js
function createStarRating(root, { name, label = 'Rating', max = 5, value = 0, onChange } = {}) {
  const controller = new AbortController();
  const { signal } = controller;
  let current = value;
  let preview = null;

  const fieldset = document.createElement('fieldset');
  fieldset.className = 'star-rating';
  const legend = document.createElement('legend');
  legend.textContent = label;
  fieldset.append(legend);

  const labels = [];
  for (let n = 1; n <= max; n++) {
    const id = `${name}-${n}`;
    const input = Object.assign(document.createElement('input'), {
      type: 'radio', name, id, value: String(n), checked: n === current, className: 'visually-hidden',
    });
    const starLabel = document.createElement('label');
    starLabel.htmlFor = id;
    starLabel.dataset.value = String(n);
    starLabel.innerHTML = `<span aria-hidden="true">★</span><span class="visually-hidden">${n} star${n === 1 ? '' : 's'}</span>`;
    labels.push(starLabel);
    fieldset.append(input, starLabel);
  }

  function paint() {
    const shown = preview ?? current;
    labels.forEach((el, i) => el.classList.toggle('filled', i < shown));
  }

  fieldset.addEventListener('change', e => {
    current = Number(e.target.value);
    paint();
    onChange?.(current);
  }, { signal });

  fieldset.addEventListener('pointerover', e => {
    const star = e.target.closest('label[data-value]');
    if (!star) return;
    preview = Number(star.dataset.value);
    paint();
  }, { signal });

  fieldset.addEventListener('pointerleave', () => {
    preview = null;
    paint();
  }, { signal });

  root.append(fieldset);
  paint();

  return {
    getValue: () => current,
    destroy() {
      controller.abort();          // removes every listener at once
      fieldset.remove();
    },
  };
}

const rating = createStarRating(document.querySelector('#rating'), {
  name: 'product-rating',
  label: 'Rate this product',
  onChange: v => console.log('rated', v),
});
```

What to say: native semantics first; one listener per event type (delegation);
`destroy()` for cleanup; star text is decorative (`aria-hidden`) and the accessible name
is "3 stars"; hover preview is pointer-only and doesn't change the value.

## 6. Worked example — Modal dialog (React)

### Requirements (agreed with the interviewer)

- Opens/closes from parent state; title, content, close button.
- Escape closes; clicking the backdrop closes (configurable).
- Focus moves into the dialog, stays there, and returns to the opener on close.
- Background is inert and doesn't scroll.
- Accessible name from the title.
- Out of scope: stacking multiple modals, animations.

### API

```tsx
<Modal open={isOpen} onClose={() => setIsOpen(false)} title="Delete file?">
  <p>This cannot be undone.</p>
  <button onClick={confirmDelete}>Delete</button>
</Modal>
```

### Implementation using native `<dialog>`

`showModal()` gives the top layer, an inert background, focus containment and Escape
handling for free — far less code than a hand-made focus trap.

```tsx
import { useEffect, useId, useRef, type ReactNode } from 'react';

type ModalProps = {
  open: boolean;
  onClose: () => void;            // must be idempotent: it can fire more than once per close
  title: string;
  children: ReactNode;
  closeOnBackdrop?: boolean;
};

export function Modal({ open, onClose, title, children, closeOnBackdrop = true }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}           // Escape or dialog.close() → keep parent state in sync
      onClick={event => {
        if (closeOnBackdrop && event.target === dialogRef.current) onClose(); // backdrop, not content
      }}
    >
      <div className="modal__content">
        <header className="modal__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" aria-label="Close dialog" onClick={onClose}>×</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
```

```css
.modal { padding: 0; border: none; border-radius: 8px; max-width: min(90vw, 32rem); }
.modal__content { padding: 1.5rem; }                 /* clicks here never target <dialog> */
.modal::backdrop { background: rgb(0 0 0 / 0.5); }
body:has(dialog[open]) { overflow: hidden; }          /* scroll lock */
```

### Edge cases to mention

- Browsers return focus to the previously focused element when a modal dialog closes —
  verify in target browsers; otherwise store `document.activeElement` and restore it.
- Use `autoFocus` on the safest control (e.g. "Cancel") for destructive dialogs.
- A text selection drag that ends on the backdrop fires `click` on the dialog — track the
  `pointerdown` target if this matters.
- Unmounting while open removes the dialog cleanly; parent state should also reset.
- Long content: make `.modal__content` scroll, not the page.
- Without `<dialog>` (very old browsers): portal + `inert` on siblings + manual focus trap.

## 7. Worked example — Accessible Tabs with roving focus (React)

Keyboard model (WAI-ARIA Tabs pattern): Tab moves into the tablist **once** (only the
selected tab is tabbable), arrow keys move between tabs, Home/End jump, Tab moves into
the panel.

```tsx
type TabItem = { id: string; label: string; content: ReactNode; disabled?: boolean };

type TabsProps = {
  tabs: TabItem[];
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
};

export function Tabs({ tabs, label, value, defaultValue, onValueChange }: TabsProps) {
  const enabled = tabs.filter(t => !t.disabled);
  const [selected, setSelected] = useControllableState({
    value,
    defaultValue: defaultValue ?? enabled[0]?.id ?? '',
    onChange: onValueChange,
  });
  const activeId = enabled.some(t => t.id === selected) ? selected : enabled[0]?.id; // never strand focus
  const baseId = useId();
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  function handleKeyDown(event: React.KeyboardEvent, id: string) {
    const index = enabled.findIndex(t => t.id === id);
    const last = enabled.length - 1;
    const nextIndex = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const nextId = enabled[nextIndex].id;
    setSelected(nextId);
    tabRefs.current.get(nextId)?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label={label}>
        {tabs.map(tab => {
          const isSelected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              ref={node => {
                if (node) tabRefs.current.set(tab.id, node);
                else tabRefs.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => setSelected(tab.id)}
              onKeyDown={event => handleKeyDown(event, tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map(tab => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== activeId}
          tabIndex={0}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
```

Trade-offs to mention: all panels are mounted (state preserved, more DOM) vs mounting
only the active one (lighter, state lost); automatic activation on arrow (above) vs
manual activation (arrow moves focus, Enter selects) for panels that are expensive to load.

### Testing it (React Testing Library)

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('arrow keys move focus and selection', async () => {
  const user = userEvent.setup();
  render(
    <Tabs
      label="Product"
      tabs={[
        { id: 'details', label: 'Details', content: 'Specs here' },
        { id: 'reviews', label: 'Reviews', content: 'Reviews here' },
      ]}
    />,
  );

  await user.tab();
  expect(screen.getByRole('tab', { name: 'Details' })).toHaveFocus();

  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tab', { name: 'Reviews' })).toHaveFocus();
  expect(screen.getByRole('tab', { name: 'Reviews' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel')).toHaveTextContent('Reviews here');
});
```

## 8. Vanilla vs React in the interview

| If asked for vanilla | If asked for React |
|---|---|
| Show the state → `render()` → delegated events pattern | Show clear state ownership and derived values |
| Build DOM with `createElement`/`textContent`; `<template>` for repeated markup | Small components, keys from stable IDs |
| Return a `destroy()` that aborts listeners/observers | Effects with cleanup; no effect for derivable state |
| Patch only what changed when re-rendering loses focus | Controlled vs uncontrolled decisions explained |
| Mention Web Components as the reusable packaging | Custom hooks for reusable behavior |

## 9. Problem bank (graded) — with the gotcha to mention

| Level | Component | Key gotcha / what impresses |
|---|---|---|
| Easy | Counter with min/max/step | Disable buttons at bounds; functional updates |
| Easy | Accordion (single/multi open) | `button` in a heading, `aria-expanded`/`aria-controls`, controlled option |
| Easy | Tabs | Roving focus, arrow keys (above) |
| Easy | Star rating | Native radios, hover preview vs value, half stars as stretch |
| Easy | Progress bar | `role="progressbar"` + `aria-valuenow`, clamp 0–100, CSS transition on `transform` |
| Easy | Modal | Native `<dialog>`, focus return, scroll lock (above) |
| Easy | Tooltip | Hover **and** focus, Escape to dismiss, `aria-describedby`, positioning/flip at edges |
| Easy | Stopwatch / countdown | Use timestamps, not tick counting (drift); cleanup intervals |
| Medium | Todo with filters + persistence | Derived filtered list, localStorage sync, stable IDs |
| Medium | Autocomplete | Debounce, abort, stale responses, combobox ARIA — [kit 01](../machine-coding/01-autocomplete/README.md) |
| Medium | File explorer tree | Recursive render, immutable updates — [kit 03](../machine-coding/03-file-tree/README.md) |
| Medium | Toast system | Context API, timers, live regions — [kit 04](../machine-coding/04-toast-system/README.md) |
| Medium | `useFetch` hook | Race conditions, abort, refetch — [kit 05](../machine-coding/05-use-fetch-hook/README.md) |
| Medium | Carousel | Looping, autoplay pause on hover/focus, reduced motion, lazy images, swipe |
| Medium | Pagination | Ellipsis algorithm, current page `aria-current`, URL sync |
| Medium | Form with validation | Validate on blur/submit, error linking via `aria-describedby`, async validation race |
| Medium | Multi-step wizard | State per step, back keeps data, URL/step sync, focus heading on step change |
| Medium | Data table: sort/filter/paginate | Derived rows, stable sort, `aria-sort`, debounce filter |
| Medium | Nested comments | List → tree, recursive component, lazy load replies |
| Medium | OTP input | Paste handling, auto-advance, backspace to previous, `autocomplete="one-time-code"` |
| Medium | Tic-tac-toe (n × n) | Winner check in O(n) per move via row/col/diagonal counters |
| Medium | Dropdown menu | Menu button pattern, arrow keys, typeahead, close on outside click |
| Hard | Date picker | Grid keyboard nav, locale/week start, min/max, time zones |
| Hard | Kanban with drag and drop | → [stage 6](stage-6-optimized-components.md) |
| Hard | Spreadsheet grid | Virtualization, cell editing, formulas → stage 6 |

## 10. Scoring

Use the rubric in [machine-coding/README.md](../machine-coding/README.md#self-review-rubric-practice-guidance-not-an-employer-scorecard)
plus these component-specific checks:

- [ ] API usage was written before implementation.
- [ ] State list is minimal; nothing derivable is stored.
- [ ] Keyboard-only run-through works.
- [ ] Screen-reader name/role/state is correct for interactive elements.
- [ ] Empty/loading/error states exist where data is async.
- [ ] Listeners, timers, observers and requests are cleaned up.

## 11. Common mistakes that lose points

- `<div onClick>` instead of `<button>`; links used as buttons.
- Building everything before anything works — no early working slice.
- Storing derived state (`filteredTodos`) and letting it drift.
- `innerHTML` with user text in vanilla solutions.
- Index keys for reorderable/deletable lists.
- Forgetting cleanup or StrictMode double effects.
- Over-engineering (generic library abstractions) instead of the agreed scope.
- Silence about known gaps at the end — always list them.

## 12. Exit gate — move to stage 6 when all are true

- [ ] Star rating (vanilla) and Modal + Tabs (React) rebuilt from memory.
- [ ] All Easy problems built; at least 6 Medium problems built within 60 minutes each.
- [ ] All five [machine-coding](../machine-coding/README.md) cores completed to their acceptance checklists.
- [ ] At least one component built in **both** vanilla and React.
- [ ] One component has RTL tests covering keyboard behavior.
- [ ] Two mock machine-coding rounds scored with the rubric, no "absent" areas.

Previous: [Stage 4](stage-4-coding-questions.md) · Next: [Stage 6 — Optimized components](stage-6-optimized-components.md)
