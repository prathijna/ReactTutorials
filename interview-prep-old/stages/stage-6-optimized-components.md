# Stage 6 — Optimized components: infinite scroll, virtualization, drag and drop

**Goal:** build components that stay fast and accessible with large data and heavy
interaction — and explain *why* each optimization works, how you measured it, and what
it costs.

Prerequisites: stage 5 gate. Background: [notes 02 §6–§7](../notes/02-browser-internals-and-rendering.md#6-reflow-repaint-and-composite)
(rendering costs), [notes 04 §5–§6](../notes/04-event-loop-and-scheduling.md#5-keeping-the-ui-responsive-breaking-up-long-tasks)
(long tasks, batching), [notes 14 §7, §11](../notes/14-from-vanilla-to-react.md#7-when-does-a-component-re-render)
(re-renders, transitions).

## 1. What this round tests

| Signal | Evidence |
|---|---|
| Measures before optimizing | Mentions Profiler / Performance panel, a metric and a target |
| Knows where time goes | Network vs JS vs rendering (style/layout/paint) vs React re-renders |
| Correct technique | Virtualize for DOM size, debounce for request volume, transitions for urgent vs non-urgent |
| Robustness | Race conditions, duplicate loads, scroll jumps, cleanup |
| Accessibility kept | Keyboard alternatives for drag, announcements, list semantics under virtualization |
| Trade-offs | Find-in-page, SEO, memory, complexity vs a library |

## 2. Measure first

| Tool | Answers |
|---|---|
| React DevTools **Profiler** ("highlight updates", "why did this render") | Which components re-render and how long they take |
| Chrome **Performance** panel with 4×–6× CPU throttling | Long tasks, layout/paint cost, forced reflows, dropped frames |
| Performance → **Interactions** track / Web Vitals extension | INP for a specific click/keypress |
| Memory panel | DOM node count, detached nodes, heap growth while scrolling |
| `performance.mark/measure` | Custom timings in code |

A good statement: *"With 5,000 rows the list renders 5,000 DOM nodes; typing in the
filter causes a 400 ms long task. Target: keep interactions under 200 ms INP. Plan:
virtualize to ~30 rows and defer the filter rendering."*

## 3. Learning ladder

| Level | Technique | Build |
|---|---|---|
| 0 | Re-render basics: state colocation, keys, derived state, `memo` + stable props | Filterable list of 2,000 items |
| 1 | Rate-limiting work: debounce, throttle, rAF batching | Search box, scroll-linked header |
| 2 | Concurrent rendering: `useDeferredValue`, `useTransition` | Keep typing smooth while a heavy list updates |
| 3 | **Infinite scroll** with IntersectionObserver | Feed with load-more fallback — [kit 02](../machine-coding/02-infinite-scroll/README.md) |
| 4 | **Virtualization** — fixed row height | 100,000-row list |
| 5 | Virtualization — variable heights, measurement, scroll anchoring | Chat/feed with mixed content |
| 6 | **Drag and drop** — native API, pointer events, keyboard alternative | Sortable list, kanban |
| 7 | Combining: virtualized + infinite + DnD, Web Workers for heavy computation | Kanban with large columns, data grid |

## 4. Avoiding unnecessary work in React

```tsx
function ProductSearch({ products }: { products: Product[] }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);              // input stays responsive
  const isStale = query !== deferredQuery;

  const results = useMemo(
    () => products.filter(p => p.name.toLowerCase().includes(deferredQuery.toLowerCase())),
    [products, deferredQuery],
  );

  return (
    <>
      <label>
        Search <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <div style={{ opacity: isStale ? 0.6 : 1 }}>
        <ResultList items={results} />                          {/* memo'd; re-renders only when results change */}
      </div>
    </>
  );
}

const ResultList = memo(function ResultList({ items }: { items: Product[] }) {
  return <ul>{items.map(p => <li key={p.id}>{p.name}</li>)}</ul>;
});
```

| Technique | Fixes | Cost |
|---|---|---|
| Move state down / pass `children` | Parent re-rendering big subtrees | Restructuring |
| `memo` + `useCallback`/`useMemo` | Children re-rendering with equal props | Comparison cost, easy to break with inline objects |
| Split contexts / selector stores | Every consumer re-rendering on any change | More providers or a store library |
| `useDeferredValue` / `useTransition` | Urgent input blocked by heavy rendering | Briefly stale UI |
| Virtualization | Too many DOM nodes | Complexity, a11y and find-in-page trade-offs |
| Web Worker | Heavy computation (sort/filter 100k rows, parsing) | Serialization cost, async API |
| React Compiler | Manual memoization boilerplate | Requires code that follows the Rules of React |

## 5. Infinite scroll

Core rules (see [kit 02](../machine-coding/02-infinite-scroll/README.md) for the full exercise):

1. A **sentinel** element at the end, watched by `IntersectionObserver` with a
   `rootMargin` so the next page loads *before* the user hits the bottom.
2. A **synchronous ref guard** so two triggers in the same frame can't start two loads.
3. Advance the cursor **only after success**; retry reloads the same cursor.
4. Keep a **"Load more" button** as a keyboard-accessible fallback.
5. Stop at the end; announce loading/end politely; abort on unmount.

```tsx
type Page<T> = { items: T[]; nextCursor: string | null };
type Status = 'idle' | 'loading' | 'error' | 'done';

function useInfiniteList<T>(fetchPage: (cursor: string | null, signal: AbortSignal) => Promise<Page<T>>) {
  const [items, setItems] = useState<T[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const loadingRef = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || status === 'done') return;
    loadingRef.current = true;
    setStatus('loading');
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const page = await fetchPage(cursor, controller.signal);
      setItems(prev => [...prev, ...page.items]);
      setCursor(page.nextCursor);
      setStatus(page.nextCursor === null ? 'done' : 'idle');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    } finally {
      loadingRef.current = false;
    }
  }, [cursor, status, fetchPage]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { items, status, loadMore };
}

function Sentinel({ onVisible, disabled }: { onVisible: () => void; disabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(onVisible);
  useLayoutEffect(() => {
    latest.current = onVisible;
  });

  useEffect(() => {
    const node = ref.current;
    if (disabled || !node) return;
    // Re-created whenever loading finishes, so a still-visible sentinel triggers the next page
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) latest.current(); },
      { rootMargin: '400px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [disabled]);

  return <div ref={ref} aria-hidden="true" style={{ height: 1 }} />;
}

function Feed() {
  const { items, status, loadMore } = useInfiniteList(fetchPosts); // fetchPosts defined at module level
  return (
    <section aria-busy={status === 'loading'}>
      <ul>
        {items.map(post => <li key={post.id}><PostCard post={post} /></li>)}
      </ul>
      {status === 'error' && <button type="button" onClick={loadMore}>Retry</button>}
      {status === 'done' ? (
        <p>You're all caught up.</p>
      ) : (
        <>
          <Sentinel onVisible={loadMore} disabled={status !== 'idle'} />
          <button type="button" onClick={loadMore} disabled={status === 'loading'}>Load more</button>
        </>
      )}
      <p role="status" className="visually-hidden">{status === 'loading' ? 'Loading more posts' : ''}</p>
    </section>
  );
}
```

### Reverse infinite scroll (chat history) — keep the scroll position

Prepending older messages pushes content down. Restore the visual position:

```tsx
const listRef = useRef<HTMLDivElement>(null);
const heightBeforePrepend = useRef(0);

function loadOlder() {
  heightBeforePrepend.current = listRef.current?.scrollHeight ?? 0;
  fetchOlderMessages();
}

useLayoutEffect(() => {                                 // before paint → no visible jump
  const el = listRef.current;
  if (el && heightBeforePrepend.current) {
    el.scrollTop += el.scrollHeight - heightBeforePrepend.current;
    heightBeforePrepend.current = 0;
  }
}, [messages]);
```

CSS `overflow-anchor` does this automatically in Chromium and Firefox, but not Safari.

## 6. Virtualization (windowing)

**Idea:** only render the rows inside the viewport (plus a few extra — **overscan**),
inside a spacer element that has the full scroll height.

```
┌ scroll container (height 600px, overflow: auto) ───────┐
│ ┌ spacer (height = total rows × row height) ─────────┐ │
│ │   rows 0–119 NOT rendered                          │ │
│ │ ▓ row 120 (absolute, translateY(4800px))           │ │  ← overscan
│ │ █ rows 125–140 visible                             │ │  ← viewport
│ │ ▓ row 145                                          │ │  ← overscan
│ │   rows 146–99,999 NOT rendered                     │ │
│ └────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

### 6.1 Fixed row height

```tsx
type VirtualListProps<T> = {
  items: T[];
  rowHeight: number;
  height: number;
  overscan?: number;
  getKey: (item: T) => string;
  renderRow: (item: T, index: number) => ReactNode;
};

export function VirtualList<T>({ items, rowHeight, height, overscan = 5, getKey, renderRow }: VirtualListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(items.length, Math.ceil((scrollTop + height) / rowHeight) + overscan);

  return (
    <div
      role="list"
      style={{ height, overflowY: 'auto' }}
      onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * rowHeight, position: 'relative' }}>
        {items.slice(first, last).map((item, offset) => {
          const index = first + offset;
          return (
            <div
              key={getKey(item)}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={index + 1}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: rowHeight,
                transform: `translateY(${index * rowHeight}px)`,
              }}
            >
              {renderRow(item, index)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

100,000 rows × 40 px in a 600 px viewport → about 25 rendered rows instead of 100,000.

### 6.2 Variable row height

Keep measured heights, compute each row's top with a running sum (**prefix sums**), and
**binary search** the first visible row.

```tsx
// offsets[i] = top of row i; offsets[n] = total height
function findFirstVisible(offsets: number[], scrollTop: number) {
  let lo = 0;
  let hi = Math.max(0, offsets.length - 2);
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (offsets[mid] <= scrollTop) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function VariableVirtualList<T>({
  items, height, estimate = 80, overscan = 3, getKey, renderRow,
}: Omit<VirtualListProps<T>, 'rowHeight'> & { estimate?: number }) {
  const sizes = useRef(new Map<string, number>());
  const [measureVersion, bumpMeasure] = useReducer((v: number) => v + 1, 0);
  const [scrollTop, setScrollTop] = useState(0);

  const offsets = useMemo(() => {
    const result = [0];
    for (const item of items) result.push(result[result.length - 1] + (sizes.current.get(getKey(item)) ?? estimate));
    return result;
  }, [items, estimate, getKey, measureVersion]);

  const start = Math.max(0, findFirstVisible(offsets, scrollTop) - overscan);
  let end = start;
  while (end < items.length && offsets[end] < scrollTop + height) end++;
  end = Math.min(items.length, end + overscan);

  // Measures once on mount; use a ResizeObserver if row content can change size later
  const measure = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const key = node.dataset.key!;
    const measured = node.getBoundingClientRect().height;
    if (sizes.current.get(key) !== measured) {
      sizes.current.set(key, measured);
      bumpMeasure();
    }
  }, []);

  return (
    <div role="list" style={{ height, overflowY: 'auto' }} onScroll={e => setScrollTop(e.currentTarget.scrollTop)}>
      <div style={{ height: offsets[items.length], position: 'relative' }}>
        {items.slice(start, end).map((item, offset) => {
          const index = start + offset;
          const key = getKey(item);
          return (
            <div
              key={key}
              ref={measure}
              data-key={key}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={index + 1}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: `translateY(${offsets[index]}px)` }}
            >
              {renderRow(item, index)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

Remaining real-world problems (why libraries exist): when rows **above** the viewport get
measured taller than estimated, content jumps — adjust `scrollTop` by the difference
(scroll anchoring); "scroll to index" before measurement; sticky headers; horizontal
virtualization; window-as-scroller. Libraries: **TanStack Virtual**, react-window,
react-virtuoso.

### 6.3 Virtualization trade-offs to say out loud

| Concern | Mitigation |
|---|---|
| Browser find-in-page can't see unrendered rows | Provide in-app search; don't virtualize short lists |
| Screen readers see only rendered rows | `aria-setsize`/`aria-posinset` (lists) or `aria-rowcount`/`aria-rowindex` (grids) |
| Focus lost when a focused row scrolls out and unmounts | Keep the focused row rendered; manage focus by index |
| Scroll restoration on back navigation | Store scroll offset/anchor item in state or the URL |
| SEO for public lists | Server-render the first page; paginated links |
| Fast flinging shows blanks | Overscan, lightweight row placeholders |

### 6.4 Virtualized + infinite

Render a virtual list over `items`; when the last rendered index is within N rows of
`items.length`, call `loadMore()` (same guard rules as §5). Show a loader row as the
last virtual item while loading.

## 7. Drag and drop

| Approach | Pros | Cons |
|---|---|---|
| HTML5 Drag and Drop API (`draggable`, `dragstart`, `dragover`, `drop`) | Built in; drag files from the OS; drag between windows | Weak touch support, limited styling of the drag image, no keyboard support |
| **Pointer events** (`pointerdown/move/up` + `setPointerCapture`) | Mouse, touch and pen; full visual control | You implement hit-testing, auto-scroll, drop logic |
| Libraries (dnd-kit, Pragmatic drag and drop, React Aria) | Sensors, collision detection, auto-scroll, **keyboard and screen-reader support** | Dependency, learning curve |

**Accessibility requirement:** dragging must never be the only way. Provide a keyboard
path (move up/down buttons, or pick up with Space → arrows → drop with Space) and
announce results in a live region (WCAG 2.2 "Dragging Movements").

### 7.1 Sortable list — native DnD plus a keyboard alternative

```tsx
type Item = { id: string; label: string };

function moveItem<T>(list: T[], from: number, to: number) {
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function SortableList({ initialItems }: { initialItems: Item[] }) {
  const [items, setItems] = useState(initialItems);
  const [announcement, setAnnouncement] = useState('');
  const dragIndex = useRef<number | null>(null);

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    setItems(list => moveItem(list, from, to));
    setAnnouncement(`${items[from].label} moved to position ${to + 1} of ${items.length}`);
  }

  return (
    <>
      <ul className="sortable">
        {items.map((item, index) => (
          <li
            key={item.id}
            draggable
            onDragStart={e => {
              dragIndex.current = index;
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={e => e.preventDefault()}       // required, otherwise drop never fires
            onDrop={e => {
              e.preventDefault();
              if (dragIndex.current !== null) move(dragIndex.current, index);
              dragIndex.current = null;
            }}
            onDragEnd={() => { dragIndex.current = null; }}
          >
            <span>{item.label}</span>
            <button type="button" aria-label={`Move ${item.label} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>↑</button>
            <button type="button" aria-label={`Move ${item.label} down`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>↓</button>
          </li>
        ))}
      </ul>
      <p role="status" aria-live="polite" className="visually-hidden">{announcement}</p>
    </>
  );
}
```

Moving focus: after a keyboard move, the button the user pressed moves with its item
(stable `key`), so focus naturally follows — verify it in the browser.

### 7.2 Pointer-based dragging (smooth, touch-friendly)

```tsx
function useDraggable() {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStart = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);
  const frame = useRef(0);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);   // keep receiving moves even outside the element
    dragStart.current = { pointerX: e.clientX, pointerY: e.clientY, ...position };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const start = dragStart.current;
    if (!start) return;
    const next = { x: start.x + e.clientX - start.pointerX, y: start.y + e.clientY - start.pointerY };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => setPosition(next));   // at most one update per frame
  };

  const onPointerUp = () => {
    dragStart.current = null;
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return {
    style: { transform: `translate(${position.x}px, ${position.y}px)`, touchAction: 'none' as const },
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
```

Why it's fast: `transform` changes are composite-only (no layout), updates are
batched to one per frame, and `touch-action: none` stops the browser from scrolling
during a touch drag.

### 7.3 Kanban board — state model

Normalize: columns hold **ordered IDs**; cards live in a lookup. Moving a card is then a
cheap, immutable update of at most two arrays.

```ts
type Card = { id: string; title: string };
type Board = { columnOrder: string[]; columns: Record<string, string[]>; cards: Record<string, Card> };

function moveCard(board: Board, cardId: string, fromColumn: string, toColumn: string, toIndex: number): Board {
  const source = board.columns[fromColumn].filter(id => id !== cardId);
  const target = fromColumn === toColumn ? source : [...board.columns[toColumn]];
  target.splice(toIndex, 0, cardId);                  // toIndex is relative to the list without the card
  return { ...board, columns: { ...board.columns, [fromColumn]: source, [toColumn]: target } };
}
```

Optimistic move with rollback:

```tsx
async function handleMove(cardId: string, from: string, to: string, toIndex: number) {
  const previous = board;
  setBoard(current => moveCard(current, cardId, from, to, toIndex));
  try {
    await api.moveCard({ cardId, toColumn: to, toIndex });
  } catch {
    setBoard(previous);
    announce('Move failed. The card was returned to its original position.');
  }
}
```

If other moves can land while the request is in flight, roll back only this card
(re-apply the inverse move) instead of restoring the whole snapshot.

Talking points: optimistic move + server persistence with rollback; fractional
ordering keys (e.g. `"a0"`, `"a0V"`) so a move updates one row on the server; auto-scroll
near edges while dragging; virtualize long columns; real-time updates from other users
(apply remote moves, resolve conflicts by server version).

## 8. Other optimized components (know the key technique)

| Component | Key techniques |
|---|---|
| Typeahead | Debounce, abort stale requests, cache by query, min length — [kit 01](../machine-coding/01-autocomplete/README.md) |
| Data grid (10k × 50) | Row **and** column virtualization, sticky header via `position: sticky`, fixed column widths, `aria-rowcount/rowindex`, sort/filter in a worker |
| Image gallery / masonry | `loading="lazy"`, `srcset`/`sizes`, `aspect-ratio` to prevent CLS, blur placeholders, IntersectionObserver for prefetch |
| Real-time ticker/dashboard | Coalesce updates per animation frame, update only changed cells, pause when hidden |
| Rich charts with many points | Canvas/WebGL instead of thousands of SVG nodes; downsample data |
| Heavy filter/sort | Web Worker ([notes 20 §4](../notes/20-extras-and-rapid-fire.md#4-web-workers-for-heavy-work)); transfer typed arrays |
| Long forms | Uncontrolled inputs / React Hook Form to avoid re-rendering the whole form per keystroke |

## 9. Practice set (graded)

1. Render 10,000 items naively; profile typing in a filter box; fix with `useDeferredValue` + `memo`. Record before/after numbers.
2. Infinite feed with sentinel, ref guard, retry, end state and load-more button — complete [kit 02](../machine-coding/02-infinite-scroll/README.md).
3. Fixed-height virtual list for 100,000 rows from memory. Verify DOM node count in DevTools.
4. Variable-height virtual list (random text lengths). Then add "scroll to index".
5. Virtualized + infinite list (load the next page near the end).
6. Chat window: reverse infinite scroll keeping position; "new messages" pill instead of auto-jumping when scrolled up.
7. Sortable list with native DnD **and** keyboard buttons + live announcements.
8. Pointer-based draggable card with rAF batching and `touch-action: none`.
9. Kanban: three columns, move cards by drag and by keyboard, optimistic persistence with rollback.
10. Data table: 10,000 rows, sticky header, sort in a Web Worker, virtualized rows.

## 10. Common mistakes that lose points

- Optimizing without measuring or naming a target.
- `memo` everywhere while passing new inline objects/functions each render.
- Infinite scroll that double-loads, skips pages on error, or never stops.
- Virtual list rows keyed by index while data is inserted/removed (state jumps rows).
- Animating `top/left/width` instead of `transform`; reading layout inside drag-move handlers.
- Drag and drop with no keyboard alternative and no announcements.
- Forgetting `preventDefault()` in `dragover` (drop never fires).
- Not cleaning up observers, animation frames and in-flight requests.

## 11. Exit gate — move to stage 7 when all are true

- [ ] I can show a before/after profile for one optimization and explain the numbers.
- [ ] Infinite scroll kit passes its acceptance checklist.
- [ ] Fixed-height virtual list written from memory in under 30 minutes.
- [ ] Variable-height virtual list works with measured rows.
- [ ] Sortable list works with mouse, touch (pointer version) and keyboard.
- [ ] Kanban move logic is immutable, optimistic and rolls back on failure.
- [ ] I can list five virtualization trade-offs and their mitigations.

Previous: [Stage 5](stage-5-component-lld.md) · Next: [Stage 7 — State and frameworks](stage-7-state-and-frameworks.md)
