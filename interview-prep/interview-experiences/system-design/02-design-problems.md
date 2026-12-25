# System design problems: real-time dashboard and state across tabs and devices

Back to the [system design index](README.md) or the [main index](../README.md).

Both answers follow the structure in [D1](01-how-to-answer-and-news-feed.md):
requirements, architecture, data, state, performance, edge cases, trade-offs.

| # | Question | Repeats |
|---|---|---|
| D3 | Design a frontend that handles real-time updates efficiently, such as a stock market dashboard | +1 |
| D4 | Keep state consistent across multiple browser tabs or devices | |

`js` blocks run as they are with `node` (version 18 or newer) or in the browser console.

---

### [+1] D3. Design a frontend system that can handle real-time updates efficiently (a stock market dashboard)

**Say this (the short version):** "The hard part is not receiving the data, it is that
updates arrive far faster than a person can read or the browser should render. So I
separate the rate at which messages arrive from the rate at which the screen updates.
Messages go into a buffer that keeps only the latest value per symbol. The buffer is
flushed to a store a few times a second, or once per frame. Each row subscribes to its
own symbol, so one price change re-renders one row. The table is virtualised, and I only
subscribe to the symbols on screen. Around that I add reconnection with backoff, gap
detection, and a visible 'data is stale' state."

#### 1. Requirements

**Questions to ask**

- How many symbols on screen, and how many updates per second for each?
- Does the user send anything (orders, subscriptions), or only receive?
- How fresh must a price be: every tick, or the latest value a few times a second?
- Is a chart needed? History, or only live values?
- What happens when the connection is lost? Is showing an old price dangerous?

**Assumed here:** a watchlist of a few hundred symbols, up to dozens of updates per
symbol per second at busy times, a sortable table and one live chart, and users who keep
the page open all day.

**Non-functional:** the page stays responsive under bursts, never silently shows stale
prices as if they were live, and does not grow in memory over a trading day.

#### 2. Architecture

```mermaid
flowchart LR
  Server[Market data service] -->|WebSocket| Socket[Socket client]
  Socket --> Buffer[Buffer: latest tick per symbol]
  Buffer -->|flush a few times a second| Store[Price store, keyed by symbol]
  Store --> Row1[Row TCS]
  Store --> Row2[Row INFY]
  Store --> Chart[Chart on canvas]
  REST[Snapshot API] -->|initial values| Store
  Socket -. connection state .-> Banner[Live or stale indicator]
```

| Part | Job |
|---|---|
| Snapshot API | The current value of every symbol when the page opens, so there is something to show before the first tick |
| Socket client | One connection. Subscribes and unsubscribes by symbol. Reconnects. |
| Buffer | Absorbs bursts. Keeps only the newest tick per symbol. |
| Store | Holds the latest price per symbol outside React, with a subscription per symbol |
| Rows | Each reads one symbol from the store |
| Chart | Drawn on a canvas, updated on the same flush |

**Transport:** WebSocket, because the client also sends messages (subscribe and
unsubscribe as rows scroll in and out). If data only flowed one way, Server-Sent Events
would be simpler. Polling cannot keep up at this rate.

#### 3. The core idea: separate arrival rate from render rate

```js
// Collect ticks without rendering. Keep only the newest one per symbol.
function createTickBuffer(onFlush) {
  const latest = new Map();
  return {
    push(tick) {
      const current = latest.get(tick.symbol);
      if (!current || tick.seq > current.seq) latest.set(tick.symbol, tick);   // an older, late tick is ignored
    },
    flush() {
      if (latest.size === 0) return;
      onFlush([...latest.values()]);        // one store update, however many ticks arrived
      latest.clear();
    },
  };
}

let storeUpdates = 0;
let rowsUpdated = 0;
const buffer = createTickBuffer(batch => {
  storeUpdates++;
  rowsUpdated += batch.length;
});

const symbols = ['TCS', 'INFY', 'HDFC', 'RELIANCE', 'ITC'];
for (let seq = 1; seq <= 10_000; seq++) {
  buffer.push({ symbol: symbols[seq % 5], price: 100 + (seq % 50), seq });    // a burst of 10,000 messages
}
buffer.push({ symbol: 'TCS', price: 1, seq: 3 });   // arrives late and is older: ignored
buffer.flush();                                     // in the browser: called from requestAnimationFrame or a timer

storeUpdates;       // 1
rowsUpdated;        // 5   (10,001 messages became 5 row updates)
```

Each row subscribes to one symbol, so a tick for TCS re-renders only the TCS row:

```tsx
function PriceRow({ symbol }: { symbol: string }) {
  const price = useSyncExternalStore(
    callback => priceStore.subscribe(symbol, callback),   // called only when this symbol changes
    () => priceStore.get(symbol),
  );
  return (
    <tr>
      <td>{symbol}</td>
      <td>{price}</td>
    </tr>
  );
}
```

#### 4. State

| State | Where | Why |
|---|---|---|
| Latest price per symbol | An external store (Zustand, Redux, or a small custom store) | It changes many times a second. Context would re-render every consumer. |
| The watchlist, column settings | Server data in a query cache | Changes rarely, needs saving |
| Sort order, filters, selected symbol | The URL | Shareable, survives refresh |
| Connection status, last update time | The store | Several components show it |
| Chart history | A fixed-size ring buffer per symbol | Bounded memory |

#### 5. Performance

| Risk | Approach |
|---|---|
| A render per message | Buffer and flush on a timer or animation frame |
| Every row re-renders on every flush | Per-symbol subscriptions and memoised rows |
| Hundreds of rows in the DOM | Virtualise the table, and subscribe only to visible symbols |
| Sorting on every tick makes rows jump | Re-sort on a slower timer, or only on user action |
| Parsing blocks the main thread | Parse and aggregate in a Web Worker. Consider a binary format. |
| The chart has thousands of DOM nodes | Draw on a canvas |
| A flash animation on every change | A CSS class toggled per change, using `transform` or `opacity` only |
| The tab is in the background | Stop rendering and reduce subscriptions on `visibilitychange`. Take a fresh snapshot on return. |
| Memory grows all day | Fixed-size buffers. No unbounded arrays of ticks. |

Measure with the Performance panel (long tasks, frame rate) and INP for sorting and
filtering while updates are flowing.

#### 6. Correctness and resilience

| Problem | Handling |
|---|---|
| The connection drops | Reconnect with exponential backoff and jitter. See [W12](../09-web-apis-and-production.md). |
| A dead connection that never closes | Heartbeat: expect a message or ping every few seconds, otherwise reconnect |
| Messages missed while disconnected | Every message has a sequence number. On a gap, fetch a new snapshot. |
| Out-of-order messages | Ignore a tick older than the one already held |
| Stale prices shown as live | Show the time of the last update, and grey out values when the connection is not healthy |
| Rounding errors in prices | The server sends prices as decimal strings or integers in the smallest unit. Format for display only. |
| Several tabs, several connections | Share one connection through a `SharedWorker`, or accept one per tab |
| The server sends more than the client can handle | Ask the server to throttle or send only the latest value per interval |

- **Accessibility:** do not announce every tick to screen readers. Offer a "pause
  updates" control. Show rises and falls with an arrow or sign as well as colour.
- **Security:** authenticate the socket with the session, and check on the server which
  symbols the user may subscribe to.

#### 7. Trade-offs to say aloud

| Decision | Chosen | Alternative | Why |
|---|---|---|---|
| Transport | WebSocket | SSE, polling | Two-way subscriptions and high frequency |
| Update rate on screen | A few times a second | Every tick | Nobody can read faster, and the UI stays responsive |
| Price state | External store with per-symbol subscriptions | Context or component state | Only the changed row re-renders |
| What to subscribe to | Visible symbols only | Everything | Less data, at the cost of a short delay when scrolling |
| After a gap | Take a new snapshot | Replay missed messages | Simpler and always correct |

**Tricky follow-ups**

- **Why not put prices in React state at the top?** Every tick would re-render the whole
  table.
- **Throttle on the client or the server?** Both. The server should not send what nobody
  will see, and the client must protect itself anyway.
- **How do you test it?** A fake socket that replays a recorded burst, with assertions on
  the number of renders and on the final values.
- **What changes for a chat or a collaborative editor?** Every message matters, so
  nothing can be dropped. Order and delivery guarantees replace "latest value wins".

Related: streaming without stutter in [R35](../08-react-more.md), and live notifications
in [W8](../09-web-apis-and-production.md).

---

### D4. How do you keep state consistent across multiple browser tabs or devices?

**Say this:** "They are two different problems. Tabs of the same browser can talk to each
other directly, so I broadcast changes with `BroadcastChannel`, or the `storage` event as
a fallback, for things like logout, theme and the cart. Devices cannot talk to each
other, so the server is the single source of truth. Each device sends its changes to the
server, and the server pushes them to the others over WebSocket or SSE, with a refetch
when a tab regains focus as the safety net. The hard part is conflicts: two places
changing the same thing. For most data I use a version number and reject a write based on
an old version. For real-time collaborative editing that is not enough and I would use a
CRDT library."

#### Across tabs of one browser

| Mechanism | How it works | Notes |
|---|---|---|
| `BroadcastChannel` | Tabs on the same origin post messages to a named channel | The simplest. The sender does not receive its own message. |
| `storage` event | Writing to `localStorage` fires an event in the other tabs | Works everywhere. Strings only. Does not fire in the tab that wrote. |
| `SharedWorker` | One worker shared by all tabs | Can hold one WebSocket for every tab. Not available in every browser. |
| Service worker | Can message all the pages it controls | Useful if you already have one |
| Web Locks API | Only one tab at a time holds a named lock | For work that must happen once, such as refreshing a token |

```js
// Two "tabs" on the same origin
const tabA = new BroadcastChannel('session');
const tabB = new BroadcastChannel('session');

tabB.onmessage = event => {
  console.log('tab B received:', event.data.type);   // tab B received: logout
  tabA.close();
  tabB.close();
};

tabA.postMessage({ type: 'logout' });                // every other tab gets it. Tab A itself does not.
```

In React, a small hook wraps it:

```tsx
function useBroadcast<T>(channelName: string, onMessage: (message: T) => void) {
  const handlerRef = useRef(onMessage);
  useEffect(() => {
    handlerRef.current = onMessage;                   // always call the newest handler
  });

  const channelRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const channel = new BroadcastChannel(channelName);
    channelRef.current = channel;
    channel.onmessage = event => handlerRef.current(event.data as T);
    return () => channel.close();                     // closing on unmount avoids a leak
  }, [channelName]);

  return useCallback((message: T) => channelRef.current?.postMessage(message), []);
}

// Log out everywhere
const broadcast = useBroadcast<{ type: 'logout' }>('session', message => {
  if (message.type === 'logout') clearSessionAndGoToLogin();
});
```

**What to sync between tabs, and what not to**

| Sync | Do not sync |
|---|---|
| Login and logout | Form drafts being typed |
| Theme and language | Scroll position, open dialogs |
| Cart contents | Which tab or panel is selected |
| "Data changed, refetch" signals | Loading and error states |

#### Across devices

```mermaid
flowchart LR
  Phone -->|1. save with base version| Server[(Server: source of truth)]
  Server -->|2. push the change| Laptop
  Server -->|2. push the change| Tablet
  Laptop -. refetch on focus or reconnect .-> Server
```

1. The server holds the truth. A device never assumes its own copy is current.
2. A change is sent to the server, usually with an optimistic update on the device.
3. The server pushes the change to the user's other devices over WebSocket or SSE.
4. As a safety net, each device refetches when the tab regains focus, when it comes back
   online, and at an interval.
5. Offline changes are queued and sent later with idempotency keys, so a retry does not
   apply twice.

**Conflicts: two devices change the same record**

| Strategy | How it works | Use when |
|---|---|---|
| Last write wins | The later save overwrites the earlier | Losing an edit now and then is acceptable: settings, a "last read" marker |
| Version check | Each save carries the version it was based on. A stale version gets a 409. | Records and forms, where silently losing an edit is not acceptable |
| Merge per field | Changes to different fields are both kept | Records with independent fields |
| CRDT or operational transformation | Every edit is merged automatically | Real-time collaborative text or drawing |

```js
// Version check: the server rejects a write that was based on an old version
const server = { note: { text: 'Buy chips', version: 1 } };

function saveNote({ text, baseVersion }) {
  if (baseVersion !== server.note.version) return { status: 409, current: server.note };   // someone saved first
  server.note = { text, version: server.note.version + 1 };
  return { status: 200, current: server.note };
}

const laptop = saveNote({ text: 'Buy chips and cards', baseVersion: 1 });
const phone = saveNote({ text: 'Buy chips today', baseVersion: 1 });      // edited from the same old copy

laptop.status;            // 200
phone.status;             // 409
phone.current.text;       // 'Buy chips and cards'   (the phone must load this version, then merge or ask the user)
```

**Tricky follow-ups**

- **Two tabs both try to refresh an expired token.** With rotating refresh tokens the
  second request fails and logs the user out. Use the Web Locks API so one tab refreshes,
  and broadcast the result to the others.
- **Why not compare timestamps from the devices?** Device clocks differ. Use a version
  number or a time assigned by the server.
- **The `storage` event did not fire.** It never fires in the tab that made the change,
  and not when the new value equals the old one.
- **Every tab opens its own WebSocket.** Elect one leader tab (Web Locks) to hold the
  connection and rebroadcast, or use a `SharedWorker`.
- **A device was offline for a day.** On reconnect, send the queued changes, then
  refetch. Some changes will conflict, so the UI needs a way to show and resolve that.
- **How would the user notice a conflict?** A message such as "This was changed on
  another device", with the choice to keep theirs, take the other, or see both.
- **Is `localStorage` a good store for shared state?** It is synchronous, limited to
  strings and a few megabytes, and readable by any script. Fine for a theme, not for
  tokens or large data.

Related: persisting state in [R9](../02-react-hooks-state-performance.md), and
permissions that change during a session in [A13](../03-react-api-and-auth.md).

---

Next: [Architecture questions](03-architecture-questions.md)
