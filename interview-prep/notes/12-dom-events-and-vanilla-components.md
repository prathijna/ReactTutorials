# 12 — DOM, events and building components in vanilla JS

## 1. What the DOM is

The **Document Object Model** is the browser's live, in-memory tree of objects
representing the page. JavaScript reads and changes it; the browser re-renders.

```mermaid
flowchart TD
  D[document] --> H[html]
  H --> HE[head] --> T[title] --> TT["#text 'Shop'"]
  H --> B[body]
  B --> M[main]
  M --> U[ul#cart]
  U --> L1[li.item]
  U --> L2[li.item]
```

- **Node** = anything in the tree (elements, text, comments, the document).
- **Element** = an HTML tag node. Most code works with elements.
- The DOM is **not** your HTML source: the parser fixes errors, scripts change it.

## 2. Selecting and traversing

```js
document.getElementById('cart');
document.querySelector('#cart .item.active');      // first match, CSS selector
document.querySelectorAll('.item');                // static NodeList
document.getElementsByClassName('item');           // LIVE HTMLCollection
el.closest('.card');                               // nearest ancestor (or self) matching
el.matches('.item.active');                        // does el match the selector?

el.parentElement; el.children; el.firstElementChild;
el.nextElementSibling; el.previousElementSibling;
```

| | `NodeList` from `querySelectorAll` | `HTMLCollection` from `getElementsBy*`, `children` |
|---|---|---|
| Live? | No (snapshot) | **Yes** — updates as the DOM changes |
| `forEach` | Yes | No (use `Array.from`) |
| Contains | Nodes | Elements |

## 3. Creating, inserting, removing

```js
const li = document.createElement('li');
li.className = 'item';
li.textContent = 'Phone';                 // safe: treated as text, not HTML
li.dataset.id = '42';                     // <li data-id="42">

list.append(li);                          // also: prepend, before, after, replaceWith
li.remove();

// Batch many inserts — one reflow instead of N
const fragment = document.createDocumentFragment();
for (const product of products) {
  const item = document.createElement('li');
  item.textContent = product.name;
  fragment.append(item);
}
list.append(fragment);

// <template> for reusable markup
const tpl = document.querySelector('#row-template');
const row = tpl.content.cloneNode(true);
```

| Property | Reads/writes | Notes |
|---|---|---|
| `textContent` | Raw text of all descendants | Fast, safe for user data |
| `innerText` | Rendered (visible) text | Layout-aware → can force reflow |
| `innerHTML` | HTML string | **XSS risk** with untrusted input; re-parses and destroys listeners |

### Attributes vs properties

```js
input.getAttribute('value');   // initial HTML attribute ("default")
input.value;                   // current live property (what the user typed)
el.classList.add('active');    // also remove, toggle, contains, replace
el.style.setProperty('--accent', '#0a7');
el.getBoundingClientRect();    // size/position relative to the viewport (forces layout)
```

## 4. Events

### Three phases

```mermaid
flowchart LR
  W[window] -->|1 capture| D[document] -->|capture| B[body] -->|capture| T((target))
  T -->|3 bubble| B2[body] -->|bubble| D2[document] -->|bubble| W2[window]
```

1. **Capture**: window → down to the target's parent.
2. **Target**: listeners on the target itself.
3. **Bubble**: back up to window (most listeners run here by default).

```js
el.addEventListener('click', handler);                      // bubble phase
el.addEventListener('click', handler, { capture: true });   // capture phase
el.addEventListener('click', handler, { once: true });      // auto-remove after first call
el.addEventListener('scroll', handler, { passive: true });  // promises not to preventDefault
el.removeEventListener('click', handler);                   // needs the same function reference

const controller = new AbortController();
el.addEventListener('click', handler, { signal: controller.signal });
window.addEventListener('resize', onResize, { signal: controller.signal });
controller.abort();                                          // removes both at once
```

| API | Effect |
|---|---|
| `event.target` | Element where the event originated (e.g., the inner `<span>`) |
| `event.currentTarget` | Element whose listener is running now |
| `event.preventDefault()` | Cancel the browser's default action (form submit, link navigation) |
| `event.stopPropagation()` | Stop moving to other elements (same-element listeners still run) |
| `event.stopImmediatePropagation()` | Also stop remaining listeners on this element |

Events that **don't bubble**: `focus`/`blur` (use `focusin`/`focusout`),
`mouseenter`/`mouseleave` (use `mouseover`/`mouseout`), `load`, `scroll` on elements.

### Event delegation

Attach **one** listener to a parent instead of one per child. Works for elements added
later and saves memory.

```js
document.querySelector('#cart').addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || !event.currentTarget.contains(button)) return;
  const id = button.closest('li').dataset.id;
  if (button.dataset.action === 'remove') removeItem(id);
  if (button.dataset.action === 'increment') increment(id);
});
```

### Custom events (component communication without frameworks)

```js
cartEl.dispatchEvent(new CustomEvent('cart:updated', {
  detail: { count: 3 },
  bubbles: true,           // let ancestors listen
  composed: true,          // cross shadow DOM boundaries
}));

document.addEventListener('cart:updated', e => badge.textContent = e.detail.count);
```

## 5. Observers — react to changes without polling

| Observer | Watches | Typical use |
|---|---|---|
| `IntersectionObserver` | Element visibility in viewport/container | Lazy images, infinite scroll, impression tracking |
| `ResizeObserver` | Element size changes | Responsive components, charts |
| `MutationObserver` | DOM tree/attribute changes | Third-party widget integration, editors |
| `PerformanceObserver` | Performance entries | Measuring LCP, long tasks |

```js
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const img = entry.target;
    img.src = img.dataset.src;
    observer.unobserve(img);
  }
}, { rootMargin: '200px' });   // start loading 200px before it appears

document.querySelectorAll('img[data-src]').forEach(img => observer.observe(img));
```

(For plain images, `<img loading="lazy">` does this natively.)

## 6. Forms

```js
form.addEventListener('submit', async event => {
  event.preventDefault();                         // stop full page reload
  if (!form.checkValidity()) return form.reportValidity(); // HTML5 constraint validation
  const data = Object.fromEntries(new FormData(form));     // { email: '...', password: '...' }
  await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
});
```

Use native attributes first: `required`, `type="email"`, `minlength`, `pattern`,
and always a `<label for>`.

## 7. A component in vanilla JS (state → render → events)

The core idea every UI library automates: **UI = render(state)**. Change state, call
render, wire events once.

```html
<div id="todo-app"></div>
```

```js
function createTodoApp(root) {
  let state = { todos: [], filter: 'all' };

  function setState(patch) {
    state = { ...state, ...patch };
    render();
  }

  function visibleTodos() {
    if (state.filter === 'done') return state.todos.filter(t => t.done);
    if (state.filter === 'open') return state.todos.filter(t => !t.done);
    return state.todos;
  }

  function render() {
    root.replaceChildren();                       // naive: rebuild everything

    const form = document.createElement('form');
    form.innerHTML = `
      <label for="new-todo">New todo</label>
      <input id="new-todo" name="title" required autocomplete="off">
      <button>Add</button>`;                      // static markup only — no user data here

    const list = document.createElement('ul');
    for (const todo of visibleTodos()) {
      const li = document.createElement('li');
      li.dataset.id = todo.id;
      const checkbox = Object.assign(document.createElement('input'), {
        type: 'checkbox',
        checked: todo.done,
      });
      checkbox.dataset.action = 'toggle';
      const text = document.createElement('span');
      text.textContent = todo.title;               // user data via textContent → no XSS
      li.append(checkbox, text);
      list.append(li);
    }

    const filters = document.createElement('div');
    for (const f of ['all', 'open', 'done']) {
      const b = document.createElement('button');
      b.textContent = f;
      b.dataset.filter = f;
      b.setAttribute('aria-pressed', String(state.filter === f));
      filters.append(b);
    }

    root.append(form, list, filters);
  }

  // Events wired ONCE on the root (delegation), so re-rendering doesn't leak listeners
  root.addEventListener('submit', e => {
    e.preventDefault();
    const title = new FormData(e.target).get('title').trim();
    if (title) setState({ todos: [...state.todos, { id: crypto.randomUUID(), title, done: false }] });
  });

  root.addEventListener('change', e => {
    if (e.target.dataset.action !== 'toggle') return;
    const id = e.target.closest('li').dataset.id;
    setState({ todos: state.todos.map(t => (t.id === id ? { ...t, done: !t.done } : t)) });
  });

  root.addEventListener('click', e => {
    const filter = e.target.dataset?.filter;
    if (filter) setState({ filter });
  });

  render();
}

createTodoApp(document.querySelector('#todo-app'));
```

Problems you'll feel immediately — and why libraries exist ([page 14](14-from-vanilla-to-react.md)):

- Rebuilding the whole tree loses **focus**, cursor position and scroll; patching
  only what changed is hard work (that's what a virtual DOM diff or signals do).
- No component composition, props, or lifecycle/cleanup conventions.
- State shared across widgets needs a custom store/pub-sub.

## 8. Web Components (native, framework-agnostic components)

Three standards: **Custom Elements**, **Shadow DOM** (style/DOM encapsulation), and
**`<template>`/`<slot>`**.

```js
class RatingStars extends HTMLElement {
  static observedAttributes = ['value'];
  #shadow = this.attachShadow({ mode: 'open' });
  #controller = null;

  connectedCallback() {               // added to the DOM
    this.#controller = new AbortController();
    this.#shadow.addEventListener('click', e => {
      const star = e.target.closest('button');
      if (!star) return;
      this.setAttribute('value', star.dataset.value);
      this.dispatchEvent(new CustomEvent('rating-change', {
        detail: { value: Number(star.dataset.value) },
        bubbles: true,
        composed: true,
      }));
    }, { signal: this.#controller.signal });
    this.#render();
  }

  disconnectedCallback() {            // removed — clean up
    this.#controller?.abort();
  }

  attributeChangedCallback() {        // observed attribute changed
    this.#render();
  }

  #render() {
    const value = Number(this.getAttribute('value') ?? 0);
    this.#shadow.innerHTML = `
      <style>
        button { background: none; border: 0; font-size: 1.5rem; cursor: pointer; }
        [aria-pressed="true"] { color: goldenrod; }
      </style>
      <slot name="label">Rating</slot>
      ${[1, 2, 3, 4, 5].map(n => `
        <button data-value="${n}" aria-label="${n} stars" aria-pressed="${n <= value}">★</button>`).join('')}
    `;
  }
}

customElements.define('rating-stars', RatingStars);
```

```html
<rating-stars value="3"><span slot="label">Rate this product</span></rating-stars>
```

Where they shine: design systems shared across React/Angular/Vue apps and
micro-frontend boundaries ([page 18](18-monolith-and-micro-frontends.md)).
Trade-offs: SSR support is still limited (Declarative Shadow DOM helps), form
participation needs `ElementInternals`, and you rebuild things frameworks provide.

## 9. DOM performance checklist

- Batch writes (DocumentFragment, `replaceChildren`), avoid read/write interleaving.
- Use `textContent` over `innerHTML`; `classList` over string concatenation.
- Delegate events; use `passive` listeners for scroll/touch.
- Virtualize long lists (render only visible rows).
- `content-visibility: auto` for long, offscreen sections.
- Clean up listeners and observers when removing components.

## 10. Interview checks

1. Node vs Element? NodeList vs HTMLCollection?
2. `textContent` vs `innerText` vs `innerHTML`?
3. Attribute vs property (`getAttribute('value')` vs `.value`)?
4. Explain capture, target and bubble phases.
5. `target` vs `currentTarget`? `stopPropagation` vs `stopImmediatePropagation` vs `preventDefault`?
6. Implement event delegation for a dynamic list.
7. How do you remove many listeners at once?
8. When would you use IntersectionObserver? MutationObserver?
9. Build a small component in vanilla JS. What gets hard as it grows?
10. What are Web Components? When are they a good choice?

Previous: [11 — Polyfills and utilities](11-polyfills-and-utilities.md) · Next: [13 — BOM, storage and device APIs](13-bom-storage-and-device-apis.md)
