# HTML, CSS and accessibility questions from real interview experiences

Back to the [index](README.md).

**How to read this page**

- `[+N]` means the topic showed up N more times in the experiences you collected.
- **Say this** is a short answer you can speak in the interview.
- To try an `html` or `css` block, paste it into a new `.html` file and open it in the
  browser, or use an online editor such as CodePen.
- `javascript` blocks need a browser page around them.

| # | Question | Repeats |
|---|---|---|
| H1 | What is semantic HTML and why does it matter? | |
| H2 | `<script>` vs `<script async>` vs `<script defer>` | |
| H3 | What are `data-*` attributes and when do you use them? | |
| H4 | What is the Shadow DOM, and why is it used? | |
| H5 | `prefetch` vs `preload` | |
| H6 | Inline vs block elements | |
| H7 | The CSS box model and `box-sizing: border-box` | |
| H8 | Flexbox vs Grid | |
| H9 | How CSS specificity works | |
| H10 | `position`: relative, absolute, fixed and sticky | |
| H11 | What is CSS isolation? | |
| H12 | Adaptive vs responsive web pages | |
| H13 | What is Tailwind CSS, and why is it popular? | |
| H14 | Accessibility: WCAG, ARIA, and making a React app accessible | +4 |
| H15 | A CSS animation is janky on mobile devices | |

---

### H1. What is semantic HTML and why does it matter?

**Say this:** "Semantic HTML means choosing elements for what the content is, not for how
it looks: `<nav>` for navigation, `<button>` for an action, `<h1>` to `<h6>` for
headings, `<table>` for tabular data. It matters for three reasons. Accessibility: screen
readers use the elements to announce roles and to jump between landmarks and headings.
Built-in behaviour: a `<button>` is focusable and reacts to Enter and Space without any
code. And search engines and other developers understand the structure of the page."

```html
<!-- Not semantic: nothing tells a browser or a screen reader what these are -->
<div class="header">
  <div class="menu"><span onclick="go('/players')">Players</span></div>
</div>
<div class="content">
  <div class="title">Tournament results</div>
  <div class="btn" onclick="save()">Save</div>
</div>

<!-- Semantic -->
<header>
  <nav aria-label="Main">
    <a href="/players">Players</a>
  </nav>
</header>
<main>
  <article>
    <h1>Tournament results</h1>
    <p>Published <time datetime="2026-12-18">18 December 2026</time></p>
    <button type="button" onclick="save()">Save</button>
  </article>
</main>
<footer>Contact: club@example.com</footer>
```

| Element | Use it for |
|---|---|
| `<header>`, `<footer>` | Introductory and closing content of the page or of a section |
| `<nav>` | A block of navigation links |
| `<main>` | The main content. One per page. |
| `<article>` | Content that makes sense by itself: a post, a card, a comment |
| `<section>` | A thematic group, normally with its own heading |
| `<aside>` | Related but secondary content |
| `<button>` | An action on the page |
| `<a href>` | Navigation to another URL |
| `<label>` | The name of a form field |
| `<ul>`, `<ol>`, `<table>` | Lists and tabular data |

**Tricky follow-ups**

- **`<button>` or `<a>`?** A link goes somewhere and has an `href`. A button does
  something. A link without `href`, or a button used for navigation, confuses assistive
  technology.
- **Why is `<div onclick>` a problem?** It cannot be reached with Tab, does not respond to
  Enter or Space, and is not announced as a control. Fixing it means adding `role`,
  `tabindex` and key handlers, which is everything `<button>` already does.
- **When are `<div>` and `<span>` correct?** For grouping and styling, when no element
  describes the meaning.
- **Heading levels.** One `<h1>` for the page topic, then levels in order without
  skipping. Choose the level for structure and set the size with CSS.
- **`<section>` vs `<article>` vs `<div>`.** An article can be lifted out and still make
  sense. A section is a titled part of something. A div means nothing.
- **Does semantic HTML change how the page looks?** Hardly. It changes what the page
  means.

---

### H2. `<script>` vs `<script async>` vs `<script defer>`

**Say this:** "A plain script blocks the HTML parser: the browser stops, downloads the
file, runs it, and only then continues building the page. Both `async` and `defer`
download the file in parallel without blocking. The difference is when they run. An
`async` script runs as soon as it has downloaded, in whatever order the files arrive, and
may interrupt parsing. A `defer` script waits until the HTML is fully parsed and runs in
document order, just before `DOMContentLoaded`. I use `defer` for application code and
`async` for independent scripts such as analytics."

| | Download | Runs | Order kept | Blocks HTML parsing |
|---|---|---|---|---|
| `<script>` | Parser stops and waits | Immediately after download | Yes | Yes |
| `<script async>` | In parallel | As soon as it arrives | No | Only while it runs |
| `<script defer>` | In parallel | After parsing, before `DOMContentLoaded` | Yes | No |
| `<script type="module">` | In parallel | Like `defer` | Yes | No |

```html
<head>
  <script src="/analytics.js" async></script>   <!-- independent: order does not matter -->
  <script src="/vendor.js" defer></script>      <!-- runs first, after the page is parsed -->
  <script src="/app.js" defer></script>         <!-- runs second, can use vendor.js and the DOM -->
</head>
```

**Tricky follow-ups**

- **Why did scripts used to go at the end of `<body>`?** To avoid blocking the page.
  `defer` in the `<head>` gives the same result and starts the download earlier.
- **Two `async` scripts where one depends on the other.** It is a race: the dependent one
  may run first and fail. Use `defer`.
- **Do `async` and `defer` work on inline scripts?** No. They need a `src`. An inline
  module script is the exception and is deferred.
- **`DOMContentLoaded` vs `load`.** `DOMContentLoaded` fires when the HTML is parsed and
  deferred scripts have run. `load` waits for images and stylesheets too.
- **A script added with JavaScript** (`document.createElement('script')`) behaves like
  `async` by default.
- **What does a bundler such as Vite do?** It emits `<script type="module">`, which is
  deferred.

---

### H3. What are `data-*` attributes and when do you use them?

**Say this:** "They are custom attributes whose names start with `data-`, for attaching
small pieces of your own data to an element without inventing invalid attributes.
JavaScript reads them through the `dataset` property, and CSS can select on them. I use
them to carry an id for event delegation, to expose a state for styling such as
`data-state='open'`, and as stable hooks for automated tests. The values are always
strings, and they are visible in the page, so nothing secret goes there."

```html
<ul id="players">
  <li data-player-id="7" data-status="active">Anu <button data-action="remove">Remove</button></li>
  <li data-player-id="9" data-status="banned">Ravi <button data-action="remove">Remove</button></li>
</ul>

<style>
  li[data-status='banned'] { color: crimson; }      /* CSS can select on the attribute */
</style>
```

```javascript
// One listener on the list instead of one per button (event delegation)
document.querySelector('#players').addEventListener('click', event => {
  const button = event.target.closest('[data-action="remove"]');
  if (!button) return;
  const row = button.closest('li');
  console.log(row.dataset.playerId);     // "7"   (data-player-id becomes dataset.playerId)
  console.log(typeof row.dataset.playerId);   // "string"   (convert with Number() when needed)
});
```

**Tricky follow-ups**

- **Naming.** `data-player-id` in HTML becomes `dataset.playerId` in JavaScript.
- **In React.** `data-*` attributes are passed through to the DOM as written:
  `<li data-player-id={player.id}>`. Usually you do not need them for data, because the
  handler can close over the value. They are still useful for CSS and tests.
- **`data-*` vs `aria-*`.** `data-*` is private to your code. `aria-*` is read by
  assistive technology. A state that users need to know about belongs in ARIA.
- **`data-testid`.** A stable hook for tests when there is no accessible role or text to
  query by. Prefer role and text queries first.
- **What should not go there?** Large objects, secrets, and anything that has a real
  attribute, such as `disabled` or `href`.

---

### H4. What is the Shadow DOM, and why is it used?

**Say this:** "The Shadow DOM is a separate, encapsulated DOM tree attached to an
element. Styles defined inside do not leak out, and the page's styles and selectors do
not reach in, so a component looks and behaves the same wherever it is placed. It is one
of the Web Components standards, and browsers use it themselves: the controls of a
`<video>` element are a shadow tree. I would use it for components that must work in any
framework or on pages I do not control, such as a design-system element or an embedded
widget."

```javascript
class PlayerBadge extends HTMLElement {
  connectedCallback() {
    const shadow = this.attachShadow({ mode: 'open' });      // create the isolated tree
    shadow.innerHTML = `
      <style>
        p { color: white; background: rebeccapurple; padding: 4px 8px; }   /* affects only this component */
      </style>
      <p><slot></slot></p>                                    <!-- the element's own content appears here -->
    `;
  }
}
customElements.define('player-badge', PlayerBadge);
```

```html
<style>
  p { color: green; }                  /* does not reach inside the badge */
</style>

<p>An ordinary paragraph: green.</p>
<player-badge>Anu</player-badge>       <!-- white on purple, whatever the page's CSS says -->
```

| | Shadow DOM | Virtual DOM |
|---|---|---|
| Provided by | The browser | A library such as React |
| Purpose | Encapsulation of markup and styles | Working out the smallest DOM update |
| Exists in the page | Yes, as a real subtree | No, it is JavaScript objects in memory |

**Tricky follow-ups**

- **Open vs closed mode.** With `open`, outside code can reach the tree through
  `element.shadowRoot`. With `closed` it cannot.
- **How do you theme a component from outside?** CSS custom properties pass through the
  boundary, and `::part()` exposes chosen elements for styling.
- **What still crosses the boundary?** Inherited properties such as `color` and `font`,
  CSS variables, and most events, which are retargeted so they appear to come from the
  host element.
- **Downsides.** Global styles and CSS frameworks do not apply inside, form elements
  inside need extra work to take part in a form, and server rendering is harder.
- **Shadow DOM vs iframe.** An iframe isolates everything: styles, scripts and layout,
  at the price of a whole separate document. Shadow DOM isolates markup and styles only.
- **Relation to micro-frontends.** It is one way to stop the styles of separately built
  parts from clashing.

---

### H5. What is the difference between `prefetch` and `preload`?

**Say this:** "Both are hints in a `<link>` tag that fetch a resource early, but for
different moments. `preload` is for something the current page definitely needs soon and
the browser would otherwise find late, such as a font referenced inside CSS or the main
image. It is fetched at high priority, immediately. `prefetch` is for something a future
navigation will probably need, such as the JavaScript of the next page. It is fetched at
low priority when the browser is idle, and kept in the cache."

| Hint | For | Priority | Example |
|---|---|---|---|
| `preload` | The current page | High, fetched now | A font, the hero image, critical CSS |
| `prefetch` | A likely next page | Low, when idle | The next route's script |
| `preconnect` | A server you will call soon | Opens DNS, TCP and TLS in advance | An API or font host |
| `dns-prefetch` | The same, cheaper | DNS lookup only | Third-party hosts |
| `modulepreload` | An ES module and its dependencies | High | Module scripts |

```html
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin />
<link rel="preload" href="/img/hero.webp" as="image" fetchpriority="high" />
<link rel="prefetch" href="/assets/players-page.js" />
<link rel="preconnect" href="https://api.example.com" />
```

**Tricky follow-ups**

- **Why does `preload` need `as`?** The browser uses it to set the priority, send the
  right headers, and reuse the file later. Without it the file can be downloaded twice.
- **Preloading everything.** Every preload competes with truly critical resources, so
  the page gets slower. The browser also warns when a preloaded file is not used within a
  few seconds.
- **Fonts need `crossorigin`,** even from your own domain, or they are fetched twice.
- **Is a prefetch guaranteed?** No. It is a hint. The browser may skip it on a slow
  connection or in data-saver mode.
- **What do frameworks do?** Next.js and React Router prefetch the code of a link when
  it appears on screen or is hovered.
- **Effect on metrics.** Preloading the main image or font improves LCP. Prefetching
  improves the next navigation, not the current page.

---

### H6. What is the difference between inline and block elements?

**Say this:** "A block element starts on a new line and takes the full width available:
`div`, `p`, `h1`, `section`, `ul`. An inline element sits within a line of text and is
only as wide as its content: `span`, `a`, `strong`, `em`. Width and height do not apply to
inline elements, and their vertical margin and padding do not push other lines away.
`inline-block` is the middle ground: it flows in the line like inline, but accepts width,
height and vertical spacing. The `display` property can change any element's behaviour."

| | Block | Inline | Inline-block |
|---|---|---|---|
| Starts on a new line | Yes | No | No |
| Default width | Full width of the parent | Its content | Its content |
| `width` and `height` | Apply | Ignored | Apply |
| Vertical margin and padding | Push other elements | Do not affect line layout | Push other elements |
| Examples | `div`, `p`, `h1`, `ul`, `section` | `span`, `a`, `strong`, `em` | `button`, `input`, `img` behave this way |

```html
<style>
  span, a { background: #dbeafe; width: 200px; height: 80px; }   /* width and height are ignored */
  .tag { display: inline-block; width: 120px; height: 40px; }    /* now they apply */
</style>

<p>Text with a <span>span</span> and a <a href="#">link</a> stays on one line.</p>
<div>A div starts on a new line</div>
<div>and so does the next one.</div>
<span class="tag">Tag 1</span><span class="tag">Tag 2</span>
```

**Tricky follow-ups**

- **Can a block element go inside an inline one?** In HTML rules a `<div>` inside a
  `<span>` or `<p>` is invalid. The browser repairs it, which in a server-rendered React
  app can cause a hydration mismatch.
- **The small gap between inline-block elements** comes from the whitespace between the
  tags in the HTML. Flexbox with `gap` avoids the problem.
- **The gap under an image.** An `<img>` sits on the text baseline. `display: block` or
  `vertical-align: middle` removes it.
- **`display: none` vs `visibility: hidden`.** `none` removes the element from layout and
  from the accessibility tree. `hidden` keeps its space but hides it.
- **Children of a flex or grid container** behave as block-level boxes, whatever element
  they are.

---

### H7. Explain the CSS box model. What does `box-sizing: border-box` change?

**Say this:** "Every element is a rectangle made of four layers: the content, the padding
around it, the border, and the margin outside the border. By default, `box-sizing` is
`content-box`, so `width` sets only the content, and padding and border are added on top:
the element ends up wider than the number I wrote. With `border-box`, `width` means the
whole visible box, including padding and border, and the content area shrinks to fit.
That is much easier to reason about, so most projects set it on every element."

```css
.card {
  width: 200px;
  padding: 20px;
  border: 5px solid;
  margin: 10px;
}

.card.content-box { box-sizing: content-box; }   /* visible width: 200 + 40 + 10 = 250px */
.card.border-box  { box-sizing: border-box; }    /* visible width: 200px. Content: 200 - 40 - 10 = 150px */

/* The usual reset */
*, *::before, *::after { box-sizing: border-box; }
```

| Layer | Inside the element's background | Counted in `width` with `border-box` |
|---|---|---|
| Content | Yes | Yes |
| Padding | Yes | Yes |
| Border | Yes | Yes |
| Margin | No, always transparent | No |

**Tricky follow-ups**

- **Margin collapsing.** Vertical margins of adjacent blocks merge into one, the larger
  of the two. It does not happen inside flex or grid containers, or with padding.
- **Why does `width: 100%` with padding overflow?** With `content-box`, the padding is
  added to the 100%. `border-box` fixes it.
- **Does `outline` take space?** No. It is drawn outside the border without affecting
  layout, which is why it is used for focus rings.
- **Padding in percent** is calculated from the width of the parent, even for top and
  bottom. That was the old trick for keeping an aspect ratio, now replaced by
  `aspect-ratio`.
- **Margin vs padding.** Padding is space inside the element and shows its background.
  Margin is space between elements.
- **Where do you see the box model?** In the Computed tab of the browser's DevTools.

---

### H8. Flexbox vs Grid: when do you use which?

**Say this:** "Flexbox lays items out in one dimension, a row or a column, and the size
of the content drives the result. Grid works in two dimensions at once, rows and columns,
and the layout drives where the content goes. I use flexbox for a line of things: a
navigation bar, a toolbar, a row of buttons, centring one item. I use grid when items
must line up in both directions: the page layout, a gallery of cards, a form with
aligned labels and fields. They are used together: grid for the page, flexbox inside each
component."

```css
/* Flexbox: one row. Logo on the left, links on the right, vertically centred. */
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

/* Grid: rows and columns together. Header and footer span both columns. */
.page {
  display: grid;
  grid-template-columns: 240px 1fr;
  grid-template-areas:
    'header header'
    'sidebar main'
    'footer footer';
  gap: 1rem;
}
.page > header { grid-area: header; }
.page > aside  { grid-area: sidebar; }
.page > main   { grid-area: main; }
.page > footer { grid-area: footer; }

/* Grid: a card gallery that picks the number of columns by itself */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

/* Centring in both directions */
.centre-with-flex { display: flex; justify-content: center; align-items: center; }
.centre-with-grid { display: grid; place-items: center; }
```

| | Flexbox | Grid |
|---|---|---|
| Dimensions | One: a row or a column | Two: rows and columns |
| Driven by | The content | The layout you define |
| Items line up across rows | No, each row is independent | Yes |
| Typical use | Navbars, toolbars, a row of cards that may wrap | Page layouts, galleries, dashboards, forms |

**Tricky follow-ups**

- **What does `flex: 1` mean?** `flex-grow: 1`, `flex-shrink: 1`, `flex-basis: 0`. The
  item takes an equal share of the free space.
- **`justify-content` vs `align-items`.** `justify-content` works along the main axis,
  `align-items` across it. Changing `flex-direction` to `column` swaps which is which.
- **`auto-fit` vs `auto-fill`.** With few items, `auto-fit` stretches them to fill the
  row. `auto-fill` keeps empty columns.
- **Long text overflows a flex item.** Flex items refuse to shrink below their content.
  `min-width: 0` on the item allows it.
- **Could you build a page layout with flexbox only?** Yes, with nested containers. Grid
  does it with less markup and keeps rows and columns aligned.
- **`order` and accessibility.** Visual reordering does not change the tab order or the
  reading order, which can confuse keyboard and screen reader users.

---

### H9. How does CSS specificity work?

**Say this:** "When several rules set the same property on one element, specificity
decides which wins. It is counted in three groups: ids, then classes, attributes and
pseudo-classes, then element names and pseudo-elements. The groups are compared from the
left, so one id beats any number of classes, and one class beats any number of elements.
If the specificity is equal, the rule that comes later in the CSS wins. Inline styles
beat any selector, and `!important` beats those, which is why it should be a last resort."

| Selector | Ids | Classes, attributes, pseudo-classes | Elements | Result |
|---|---|---|---|---|
| `p` | 0 | 0 | 1 | 0-0-1 |
| `.card` | 0 | 1 | 0 | 0-1-0 |
| `ul li.active` | 0 | 1 | 2 | 0-1-2 |
| `a:hover` | 0 | 1 | 1 | 0-1-1 |
| `input[type="text"]` | 0 | 1 | 1 | 0-1-1 |
| `#header .nav a` | 1 | 1 | 1 | 1-1-1 |
| `style="..."` on the element | | | | Beats every selector |
| `!important` | | | | Beats everything except another `!important` |

```html
<style>
  #title { color: red; }             /* 1-0-0: wins */
  .heading.large { color: blue; }    /* 0-2-0 */
  h1 { color: green; }               /* 0-0-1 */
  .heading { color: orange; }        /* 0-1-0: later than .heading.large, but less specific */
</style>

<h1 id="title" class="heading large">This is red</h1>
```

**Tricky follow-ups**

- **Do eleven classes beat one id?** No. The groups are compared separately, not added
  up as one number.
- **Zero specificity.** The universal selector `*`, combinators (`>`, `+`, a space) and
  `:where()` add nothing. `:is()` and `:not()` take the specificity of their most
  specific argument.
- **Inherited values.** A value inherited from a parent loses to any rule that targets
  the element directly, even `*`.
- **Why avoid `!important`?** The only way to override it is another `!important`, and
  the stylesheet turns into a contest.
- **How do you keep specificity low?** Style with single classes, avoid ids and deep
  nesting in selectors, and use CSS Modules, a naming scheme such as BEM, or `@layer`.
- **`@layer`.** A rule in a later layer wins over an earlier layer regardless of
  specificity, which is how a reset or a framework is kept "below" your own styles.

---

### H10. `position`: relative, absolute, fixed and sticky

**Say this:** "The default is `static`: the element sits in the normal flow, and `top` or
`left` do nothing. `relative` keeps the element's place in the flow but lets me shift it
from that place, and it becomes the reference for absolutely positioned children.
`absolute` takes the element out of the flow and positions it against the nearest
ancestor that has a position other than static. `fixed` positions it against the browser
window, so it stays put when the page scrolls. `sticky` behaves like relative until the
page scrolls past a threshold, then it sticks, and it is released when its parent
scrolls away."

| Value | Stays in the normal flow | Positioned relative to | Scrolls with the page | Typical use |
|---|---|---|---|---|
| `static` | Yes | Nothing. Offsets are ignored. | Yes | The default |
| `relative` | Yes, its space is kept | Its own normal position | Yes | A small nudge, or an anchor for absolute children |
| `absolute` | No | The nearest positioned ancestor | Yes, with that ancestor | Badges, tooltips, dropdown menus |
| `fixed` | No | The viewport | No | A header that stays on screen, a chat button |
| `sticky` | Yes | Its scroll container, after a threshold | Until it reaches the threshold | Table headers, section headings |

```css
.card { position: relative; }                    /* the anchor for the badge */
.card .badge {
  position: absolute;
  top: 8px;
  right: 8px;                                    /* the top-right corner of the card */
}

.site-header { position: fixed; top: 0; left: 0; right: 0; z-index: 10; }
main { padding-top: 64px; }                      /* the fixed header no longer takes space, so leave room for it */

thead th { position: sticky; top: 0; background: white; }   /* stays visible while the table scrolls */

.overlay { position: fixed; inset: 0; }          /* inset: 0 is top, right, bottom and left all 0 */
```

**Tricky follow-ups**

- **`sticky` does not stick.** The usual causes: no `top` value, an ancestor with
  `overflow: hidden` or `auto`, or a parent that is no taller than the element.
- **What if no ancestor is positioned?** An absolute element is positioned against the
  page itself.
- **`fixed` inside a transformed parent.** If an ancestor has `transform`, `filter` or
  `perspective`, the element is positioned against that ancestor, not the viewport.
- **`z-index` has no effect.** It works on positioned elements and on flex and grid
  items, and only within the same stacking context. A child cannot rise above its
  parent's stacking context.
- **Centring with absolute positioning.** `top: 50%; left: 50%; transform: translate(-50%,
  -50%)`, or `inset: 0; margin: auto` with a set size.
- **Relative vs absolute and layout.** A relative element still takes up its original
  space. An absolute element takes none, so the content after it moves up.

---

### H11. What is CSS isolation?

**Say this:** "CSS is global by default: any rule can match any element on the page, so
one component's styles can break another's, and the larger the app, the worse it gets.
CSS isolation means scoping styles to the component they belong to. There are several
ways to get it. CSS Modules rename classes at build time so they are unique. CSS-in-JS
libraries generate scoped class names. Utility classes avoid writing new selectors at
all. The Shadow DOM gives real isolation enforced by the browser. Frameworks have it
built in under different names: scoped styles in Vue, view encapsulation in Angular, and
CSS isolation in Blazor."

| Approach | How it isolates | Notes |
|---|---|---|
| Naming convention (BEM) | Unique names by discipline: `.card__title--large` | No tooling, but relies on everyone following it |
| CSS Modules | The build renames `.title` to something like `.Card_title_x7f2` | Plain CSS, very common with React |
| CSS-in-JS (styled-components, Emotion) | Generates a unique class per component | Styles can depend on props. Has a runtime cost. |
| Utility classes (Tailwind) | No custom selectors to collide | See H13 |
| Shadow DOM | The browser enforces the boundary | True isolation, both directions. See H4. |
| `@scope` | A rule applies only inside a given subtree | A newer CSS feature |
| `@layer` | Orders whole groups of styles | Controls priority, not scope |

```css
/* Card.module.css */
.title { font-size: 1.25rem; }       /* local to this file after the build */
```

```tsx
import styles from './Card.module.css';

export function Card({ title }: { title: string }) {
  return <h2 className={styles.title}>{title}</h2>;   // rendered as class="Card_title_x7f2"
}
```

**Tricky follow-ups**

- **What still leaks through isolation?** Inherited properties such as `color` and
  `font-family`, CSS custom properties, and global resets. That is usually wanted: it is
  how theming works.
- **Theming with isolated components.** Define design tokens as CSS custom properties on
  `:root` and read them inside each component.
- **Micro-frontends.** Two teams shipping different versions of the same global
  stylesheet is the classic clash. Prefixes, CSS Modules or Shadow DOM prevent it.
- **Global styles you still need.** A reset, fonts and tokens, kept in one small global
  file.
- **Is it the same as the `contain` property?** No. `contain` is about rendering
  performance: it tells the browser that an element's layout and paint are independent
  of the rest of the page.

---

### H12. Adaptive vs responsive web pages

**Say this:** "A responsive page has one fluid layout that adjusts continuously to any
width, using relative units, flexbox, grid and media queries. An adaptive page has a few
separate fixed layouts designed for particular screen sizes or devices, and the right one
is chosen, sometimes on the server from the device type. Responsive is the default today
because one codebase covers every screen, including sizes that do not exist yet. Adaptive
techniques are still used on top, for example serving a smaller image or a different
navigation component on phones."

| | Responsive | Adaptive |
|---|---|---|
| Layouts | One, fluid | Several, fixed, one per target size |
| Between breakpoints | Stretches and reflows smoothly | Stays the same until the next layout is chosen |
| Decided by | CSS in the browser | Breakpoints, or device detection on the server |
| Effort | One design that flexes | A design and testing per layout |
| New screen sizes | Work without changes | May fall between layouts |
| Good for | Almost all sites | Very different experiences per device, or tuning an existing desktop site |

```css
/* Responsive: fluid, with one adjustment when there is room */
.container { width: min(100% - 2rem, 1200px); margin-inline: auto; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }

/* Adaptive: fixed widths that jump at set points */
.container-adaptive { width: 320px; }
@media (min-width: 768px)  { .container-adaptive { width: 720px; } }
@media (min-width: 1200px) { .container-adaptive { width: 1140px; } }
```

**Tricky follow-ups**

- **Is using media queries "adaptive"?** No. Responsive design uses them too. The
  difference is whether the layout is fluid between the breakpoints.
- **Server-side device detection.** It can send less HTML and JavaScript to phones, but
  user-agent detection is unreliable and the two versions can drift apart.
- **Mobile-first.** Write the small-screen styles as the base and add to them with
  `min-width` queries.
- **Container queries** take responsive design further: a component adapts to the space
  it is given, not to the screen.

How to build responsive layouts is in
[P4](05-project-typescript-accessibility.md).

---

### H13. What is Tailwind CSS, and why has it become so popular?

**Say this:** "Tailwind is a utility-first CSS framework. Instead of writing my own
classes and CSS rules, I compose small single-purpose classes in the markup, such as
`flex`, `p-4` and `text-sm`. It became popular for practical reasons. I do not invent
class names or switch between files. Spacing, colours and sizes come from one scale, so
the UI stays consistent. Responsive and state variants are written in place, like
`md:flex` and `hover:bg-blue-700`. And the build generates only the classes I actually
use, so the CSS file stays small and nothing becomes dead code. The cost is long class
lists in the markup and a vocabulary to learn."

```tsx
// Without Tailwind: a class name, and a separate CSS file to write and maintain
const plain = <button className="save-button">Save</button>;

// With Tailwind: the styles are the classes
const withTailwind = (
  <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 disabled:opacity-50 md:px-6">
    Save
  </button>
);

// Repetition is removed by making a component, not a new CSS class
function Button({ children, ...props }: ComponentProps<'button'>) {
  return (
    <button className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700" {...props}>
      {children}
    </button>
  );
}
```

| Advantages | Disadvantages |
|---|---|
| No naming, no switching between files | Long, noisy class lists |
| A consistent scale for spacing, colour and type | A vocabulary to learn |
| Small production CSS: only used classes are generated | Needs a build step |
| Responsive, hover, focus and dark variants in place | Markup and styling are mixed, which some teams dislike |
| No specificity fights and no dead CSS | Class names must be written out in full |

**Tricky follow-ups**

- **Tailwind vs Bootstrap.** Bootstrap gives ready-made components such as `.btn` and
  `.card`. Tailwind gives building blocks, and you design the components.
- **Is it the same as inline styles?** No. Inline styles cannot express hover, focus or
  media queries, and have no shared scale.
- **Why does a dynamic class not work?** The build scans the source for complete class
  names. `` `bg-${color}-500` `` is never seen as a class, so nothing is generated. Map
  values to full class names instead.
- **Customising the design.** Colours, spacing and fonts are defined in the theme
  configuration, and the utilities follow.
- **Does Tailwind make a site accessible?** No. It only styles. Semantics, focus
  handling and ARIA are still your job.
- **Tailwind vs CSS Modules.** Both avoid global clashes. CSS Modules keep the styles in
  CSS files. Tailwind keeps them in the markup.

---

### [+4] H14. Accessibility: what is WCAG, what are ARIA attributes, and how do you make a React app accessible?

Asked as: "How do you make a web page accessible (a11y)?", "How have you implemented
accessibility features in a web application?", "What is WCAG? Why is accessibility
important? How do you make a React app accessible? What are ARIA attributes?", "How do
you approach accessibility and ensure inclusive user experiences?"

**Say this:** "Accessibility means people with disabilities can use the product: with a
screen reader, with a keyboard only, at high zoom, or with motion turned off. The
standard is WCAG, the Web Content Accessibility Guidelines. It has four principles:
content must be perceivable, operable, understandable and robust. It has three levels, A,
AA and AAA, and AA is the usual target and the one most laws refer to. In practice I
start with semantic HTML, make everything work from the keyboard with a visible focus
indicator, give every input a label and every image alternative text, keep enough colour
contrast, and manage focus when a dialog opens or a page changes. ARIA is for the cases
where HTML has no suitable element. I test with the keyboard, with a screen reader, and
with automated checks."

**The checklist**

| Area | What to do |
|---|---|
| Structure | Semantic elements, one `<h1>`, headings in order, landmarks (`header`, `nav`, `main`) |
| Keyboard | Every control reachable with Tab and usable with Enter or Space. No keyboard traps. |
| Focus | A visible focus ring. Move focus into a dialog when it opens and back when it closes. |
| Forms | A `<label>` for every input, errors linked with `aria-describedby`, `aria-invalid` |
| Images and icons | `alt` text. `alt=""` for decoration. `aria-label` on icon-only buttons. |
| Colour | Contrast of at least 4.5:1 for normal text. Never colour as the only signal. |
| Dynamic content | Announce changes with a live region: `role="status"` or `role="alert"` |
| Motion | Respect `prefers-reduced-motion` |
| Zoom | Usable at 200% zoom and on small screens |

**ARIA attributes**

ARIA (Accessible Rich Internet Applications) is a set of attributes that tell assistive
technology what an element is and what state it is in. They change nothing visually and
add no behaviour.

| Kind | Examples | Meaning |
|---|---|---|
| Roles | `role="dialog"`, `role="tab"`, `role="alert"` | What the element is |
| Names and descriptions | `aria-label`, `aria-labelledby`, `aria-describedby` | What it is called, and extra help text |
| States | `aria-expanded`, `aria-selected`, `aria-checked`, `aria-invalid`, `aria-busy` | Its current condition |
| Relationships | `aria-controls`, `aria-activedescendant` | Which other element it affects or points at |
| Live regions | `aria-live="polite"`, `role="status"` | Announce changes without moving focus |
| Hiding | `aria-hidden="true"` | Remove decorative content from the accessibility tree |

```tsx
function PlayerForm({ error, onRemove }: { error?: string; onRemove: () => void }) {
  return (
    <form>
      {/* A real label linked to its input. In React the attribute is htmlFor. */}
      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'email-error' : undefined}
      />
      {error && (
        <p id="email-error" role="alert">
          {error}
        </p>
      )}

      {/* An icon-only button needs a name. The icon itself is hidden from screen readers. */}
      <button type="button" aria-label="Remove player" onClick={onRemove}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
        </svg>
      </button>

      {/* Announced by screen readers when the text changes, without moving focus */}
      <p role="status">Saved</p>
    </form>
  );
}
```

```css
/* Never remove the focus indicator without replacing it */
:focus-visible { outline: 2px solid #1d4ed8; outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

**In a React app specifically**

- Use real elements: `<button>`, `<a>`, `<label>`. Fragments avoid extra `<div>`s that
  would break lists and tables.
- Manage focus with refs: into a modal on open, back to the trigger on close, and to the
  page heading after a route change.
- Add `eslint-plugin-jsx-a11y` to catch missing labels and `alt` text while coding.
- In tests, query by role and accessible name (`getByRole('button', { name: 'Save' })`).
  A test that cannot find an element this way has found an accessibility problem.
- Run axe or Lighthouse in the pipeline.

**Why it matters**

- A large share of users have a permanent, temporary or situational limitation: low
  vision, a broken arm, bright sunlight on a phone.
- It is a legal requirement in many markets.
- It improves the product for everyone: keyboard users, better structure for search
  engines, and components that are easier to test.

**Tricky follow-ups**

- **The first rule of ARIA.** Do not use ARIA when a native element does the job. A
  `<button>` is better than `<div role="button">`.
- **Does `role="button"` make a div a button?** Only in name. You still have to add
  `tabindex="0"` and handle Enter and Space.
- **`tabindex` values.** `0` puts the element in the normal tab order. `-1` makes it
  focusable from code only. Positive values reorder focus and should be avoided.
- **A modal dialog.** Focus moves inside, Tab stays inside, Escape closes it, focus
  returns to the button that opened it, and the page behind is inert. The native
  `<dialog>` element does most of this.
- **`aria-hidden` vs `display: none`.** `display: none` hides from everyone.
  `aria-hidden="true"` hides from assistive technology only, and must never be put on
  something focusable.
- **Do automated tools prove a page is accessible?** No. They catch only part of the
  problems, such as missing labels and low contrast. Keyboard and screen reader testing
  are still needed.
- **Describe something you actually did.** Have one real example: a form whose errors
  were not announced, a modal that lost focus, a contrast fix.

An accessible autocomplete is in [P8](05-project-typescript-accessibility.md), an
accessible virtual list in [R36](08-react-more.md), and accessibility across a large
application in [system design D13](system-design/03-architecture-questions.md).

---

### H15. A CSS animation is janky on mobile devices. How do you identify and fix the issue?

**Say this:** "Jank means dropped frames. At 60 frames a second the browser has about 16
milliseconds for each frame, and a phone is several times slower than my laptop. First I
find where the time goes: I connect the real phone to DevTools, or throttle the CPU, and
record the animation in the Performance panel. It shows whether each frame is spent in
layout, in paint or in JavaScript. The most common cause is animating a property that
forces layout or paint on every frame, such as `width`, `height`, `top`, `left` or
`box-shadow`. The fix is to animate only `transform` and `opacity`, which the compositor
can do on the GPU without layout or paint. After that I reduce what has to be painted,
keep JavaScript out of the animation, and respect `prefers-reduced-motion`."

| Property being animated | What the browser redoes each frame | Cost |
|---|---|---|
| `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size` | Layout, then paint, then composite | Highest |
| `color`, `background`, `box-shadow`, `border-radius` | Paint, then composite | Medium |
| `transform`, `opacity` | Composite only | Lowest |

```css
/* Janky: `left` changes layout on every frame */
.drawer { position: absolute; left: -300px; transition: left 300ms; }
.drawer.open { left: 0; }

/* Smooth: `transform` is handled by the compositor */
.drawer { transform: translateX(-100%); transition: transform 300ms ease-out; }
.drawer.open { transform: translateX(0); }

/* Animating a shadow repaints every frame. Fade in a layer that already has the shadow instead. */
.card { position: relative; }
.card::after {
  content: '';
  position: absolute;
  inset: 0;
  box-shadow: 0 12px 24px rgb(0 0 0 / 0.3);
  opacity: 0;
  transition: opacity 200ms;
}
.card:hover::after { opacity: 1; }

/* Some users get ill from motion. Honour their setting. */
@media (prefers-reduced-motion: reduce) {
  .drawer { transition: none; }
}
```

JavaScript can cause the same problem by reading layout between writes:

```javascript
// Layout thrashing: each read after a write forces the browser to recalculate layout
for (const box of boxes) {
  box.style.width = `${box.parentElement.offsetWidth / 2}px`;
}

// Read everything first, then write everything
const widths = boxes.map(box => box.parentElement.offsetWidth);
boxes.forEach((box, index) => {
  box.style.width = `${widths[index] / 2}px`;
});
```

**How to identify it**

1. Reproduce on a real mid-range phone, connected through remote debugging, or with 4x
   to 6x CPU throttling.
2. Record the animation in the Performance panel. In the Frames row, dropped frames are
   marked. In the Main track, look for purple (layout), green (paint) or yellow
   (JavaScript) work repeating on every frame.
3. In the Rendering tab, turn on "Paint flashing". Areas repainted during the animation
   flash. Ideally nothing does.
4. Open the Layers panel to check that the animated element has its own layer, and that
   there are not hundreds of layers.
5. Fix, record again, and compare the frame rate.

| Cause | Fix |
|---|---|
| Animating layout or paint properties | Use `transform` and `opacity` |
| Large blurs, shadows, gradients or `backdrop-filter` | Simplify, shrink the area, or fade a prepared layer |
| JavaScript running on every scroll or touch event | CSS animation, `requestAnimationFrame`, passive listeners, `IntersectionObserver` |
| Layout thrashing | Batch reads, then writes |
| Animating `height` (an accordion) | Animate `grid-template-rows` from `0fr` to `1fr`, or use `transform: scaleY` |
| Too many elements animating at once | Animate a container, or stagger |
| Images decoded during the animation | Size and decode them beforehand |

**Tricky follow-ups**

- **Why is it smooth on desktop and janky on the phone?** A slower CPU and GPU, and a
  dense screen that has several times more pixels to paint.
- **`will-change: transform`.** It tells the browser to prepare a layer in advance. Use
  it on the few elements that need it, and remove it afterwards. Each layer uses memory,
  and too many makes things worse.
- **Why can the compositor animate `transform` even when JavaScript is busy?** It runs on
  a separate thread from the main thread, and only moves a layer that is already painted.
- **CSS animation or JavaScript animation?** CSS, or the Web Animations API, for simple
  transitions. JavaScript with `requestAnimationFrame` when each frame depends on logic.
  Never `setInterval`.
- **Moving an element from one place to another.** The FLIP technique: measure the first
  and last positions, then animate the difference with `transform`.
- **How do you confirm the fix for real users?** A smoother recording in the lab, and no
  regression in INP or CLS in the field.

---

Next: [More React questions](08-react-more.md)
