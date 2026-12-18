# System design: how to answer, and a worked news feed

Back to the [system design index](README.md) or the [main index](../README.md).

| # | Question | Repeats |
|---|---|---|
| D1 | How to answer a frontend system design question | |
| D2 | Design a news feed like Twitter's | |

---

### D1. How to answer a frontend system design question

One write-up described failing this round by opening with "I'd use React with `useState`
for the posts array". The interviewer stopped them. They did not want code. They wanted
to hear how the candidate breaks a vague product problem into components, data flow and
trade-offs, out loud, before writing anything. The same person passed the next round by
narrating their thinking on a whiteboard first.

**What the interviewer is scoring**

| Area | A weak answer | A strong answer |
|---|---|---|
| Component breakdown | "One Feed component" | `PostList`, `PostCard`, `Composer`, each with a clear job and clear inputs |
| State management reasoning | Names a library | Says what is local, what is shared, what is server data, and why |
| Data fetching strategy | "Call the API in `useEffect`" | Pagination or infinite scroll, caching, optimistic updates for actions such as likes |
| Performance trade-offs | "Use `useMemo`" | Virtualising long lists, avoiding re-renders on scroll, and the cost of each choice |
| Edge cases | None, or only the happy path | Empty feed, failed request, slow network, duplicates from real-time updates |

**A structure to follow (about 45 minutes)**

| Step | Minutes | What you do | What you say |
|---|---|---|---|
| 1. Requirements | 5 | Ask questions. Write down what is in and out of scope. | "Before I design anything, let me confirm what we are building." |
| 2. High-level architecture | 5 | Draw the boxes: browser, CDN, API, real-time channel. Pick the rendering approach. | "Here are the main parts and how they talk." |
| 3. Component breakdown | 5 | Draw the component tree for the main screen. | "The page splits into these components, and this is what each one owns." |
| 4. Data model and API | 8 | List the entities, the endpoints, and how lists are paginated. | "This is the shape of a post, and these are the calls the UI needs." |
| 5. State | 5 | Sort every piece of state into server, URL, shared client, or local. | "This lives in the cache, this in the URL, this stays local, because..." |
| 6. Key interactions | 5 | Walk through one or two flows end to end. | "When the user likes a post, this happens, and if the request fails, this." |
| 7. Performance | 5 | Name the biggest risks and how you would handle and measure them. | "The risk here is a very long list, so..." |
| 8. Edge cases and quality | 5 | Errors, empty states, accessibility, security, monitoring. | "Things that will go wrong in production are..." |
| 9. Summary | 2 | Restate the design and the main trade-offs. | "To summarise, and what I would do with more time." |

A well-known name for the core of this is RADIO: Requirements, Architecture, Data model,
Interface (the API), Optimisations.

**Questions to ask in step 1**

- Who uses it, and on what devices? Mostly mobile? Slow networks?
- Which features are in scope for this discussion, and which are not?
- How much data: how many items in a list, how often does it change?
- Does it need to update in real time? How fresh must the data be?
- Is the page public (search engines matter) or behind a login?
- Any hard requirements: offline use, accessibility level, supported browsers?

**How to talk about a trade-off**

Use one sentence with three parts: the choice, the reason, and the cost.

> "I would use cursor pagination instead of page numbers, because new posts arrive
> constantly and page numbers would show duplicates. The cost is that the user cannot
> jump to page 50."

**Mistakes that fail the round**

- Starting with code, a hook or a library name.
- Not asking a single question, so you design the wrong thing.
- Thinking in silence. The interviewer can only score what they hear.
- Describing only the happy path.
- Presenting every choice as obviously right, with no cost.
- Going deep on one area (usually components) and running out of time for the rest.

**How this differs from backend system design**

A backend round is about databases, queues and scaling servers. A frontend round is
about what happens in the browser: components, state, the API contract as the client
sees it, rendering, loading and runtime performance, accessibility, and behaviour on bad
networks. Mention the backend only as far as the client depends on it.

---

### D2. Design a news feed like Twitter's

Below is a full answer in the structure from D1. In an interview you would say this
aloud and draw the diagrams.

#### 1. Requirements

**Functional (in scope)**

- See a feed of posts, newest first, with text and optional images.
- Scroll to load older posts.
- Create a post.
- Like and unlike a post.
- Be told when new posts are available.

**Out of scope for this discussion:** comments thread, direct messages, ads, search, the
ranking algorithm.

**Non-functional**

- Fast first load, also on a mid-range phone on a slow network.
- Smooth scrolling after thousands of posts.
- Works with a keyboard and a screen reader.
- Does not lose what the user typed when a request fails.

**Assumptions to state:** users are logged in, the feed is personal, most traffic is
mobile, and the backend can give a cursor-paginated feed and a real-time channel.

#### 2. High-level architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Feed page components] --> Cache[Query cache]
    UI --> Local[Local UI state]
    Cache --> Client[API client]
    RT[Real-time client] --> Cache
  end
  Client -->|HTTPS, JSON| API[Feed API]
  RT -->|SSE or WebSocket| Stream[Real-time service]
  UI -->|images, JS, CSS| CDN[CDN]
```

- **Rendering:** render the first page of the feed on the server so content appears
  quickly, then continue on the client. If the feed is only for logged-in users and SEO
  does not matter, a client-rendered app with a skeleton is simpler and acceptable.
- **API client:** one module that adds authentication, checks the status, and converts
  errors into one shape.
- **Query cache:** holds server data (TanStack Query or similar). Components read from
  it. Nothing copies server data into another store.
- **Real-time client:** one connection that writes into the same cache.

#### 3. Component breakdown

```mermaid
flowchart TD
  FeedPage --> Composer
  FeedPage --> NewPostsBanner
  FeedPage --> PostList
  PostList --> PostCard
  PostList --> FeedStates[Skeleton, EmptyState, ErrorState]
  PostCard --> PostHeader
  PostCard --> PostBody
  PostCard --> PostActions
  PostBody --> PostMedia
  PostActions --> LikeButton
```

| Component | Responsibility | State it owns |
|---|---|---|
| `FeedPage` | Lays out the page, starts the feed query and the real-time connection | None of its own |
| `Composer` | The text box, attachments, submit | The draft text, the submitting flag |
| `NewPostsBanner` | "3 new posts", click to show them | None. Reads the count of buffered posts. |
| `PostList` | Renders posts, virtualised, and asks for the next page near the end | Scroll position |
| `PostCard` | One post. Memoised, receives a post id or a post object. | "Show more" expanded or not |
| `LikeButton` | The like action with an optimistic update | None. The like state is in the cache. |
| Skeleton, EmptyState, ErrorState | What the user sees when there is no content yet | None |

`PostCard` is split so that a like on one post re-renders only that card's actions, not
the whole list.

#### 4. Data model and API

```ts
type User = { id: string; name: string; handle: string; avatarUrl: string };

type Post = {
  id: string;
  author: User;
  text: string;
  media: Array<{ url: string; width: number; height: number; alt: string }>;   // sizes prevent layout jumps
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  createdAt: string;                                    // ISO time, formatted on the client
};

type FeedPage = { items: Post[]; nextCursor: string | null };   // null means there are no older posts
```

| Call | Purpose | Notes |
|---|---|---|
| `GET /feed?cursor=<c>&limit=20` | One page of posts, older than the cursor | Returns `{ items, nextCursor }` |
| `POST /posts` | Create a post | Sends an idempotency key. Returns the created post. |
| `PUT /posts/:id/like`, `DELETE /posts/:id/like` | Like and unlike | Idempotent, so a retry is safe |
| `GET /feed/stream` (SSE) | Events: `post_created`, `post_updated`, `post_deleted` | The client sends the last event id when reconnecting |

**Why a cursor and not page numbers?** New posts arrive all the time. With `?page=2`,
every new post shifts the pages, and the user sees a post twice or misses one. A cursor
means "posts older than this one", which stays correct.

#### 5. State

| State | Where it lives | Why |
|---|---|---|
| Posts and pages of the feed | Query cache, as an infinite query | It is server data: it needs caching, refetching and invalidation |
| Which feed or tab is shown | The URL | It can be shared and survives a refresh |
| Logged-in user, theme | Context | Needed everywhere, changes rarely |
| Composer draft | Local state in `Composer` (optionally saved to `sessionStorage`) | Only the composer needs it |
| "Show more" on a post | Local state in `PostCard` | Pure UI state |
| New posts not yet shown | A small buffer next to the cache | They must not move the list while the user reads |

#### 6. Key interactions

**Liking a post (optimistic update)**

1. The user clicks Like.
2. The cache is updated at once: `likedByMe: true`, `likeCount + 1`. The UI responds
   immediately.
3. The request is sent.
4. On success, the server's count replaces the optimistic one.
5. On failure, that one change is undone and a short message is shown.
6. A second click while the request is pending is ignored or queued, so two requests
   cannot arrive in the wrong order.

**Creating a post**

1. The post is added to the top of the feed with a temporary id and a "sending" state.
2. On success, the temporary entry is replaced by the real post from the server.
3. On failure, the entry shows "Failed to send. Retry", and the text is not lost.

**New posts arriving in real time**

1. An event arrives on the stream.
2. The post is not inserted at the top, because the content would jump under the user's
   finger.
3. It is put in the buffer, and the banner shows "3 new posts".
4. When the user clicks the banner, or is already at the top, the buffered posts are
   added and the page scrolls to the top.
5. Every post is checked by id before it is added, so a post that came from both the
   stream and a page fetch appears once.

#### 7. Performance

| Risk | Approach | Cost |
|---|---|---|
| Thousands of posts in the DOM | Virtualise the list: render only what is near the viewport | Rows have different heights, so they must be measured. Find-in-page no longer sees everything. |
| Images dominate the download | Responsive sizes, lazy loading below the fold, modern formats, a CDN | Needs an image service |
| Layout jumps as images load | The API returns width and height, and the space is reserved | The backend must store dimensions |
| Every like re-renders the list | Memoised `PostCard`, and cache updates that change one post only | More care with references |
| Slow first load | Server-render the first page, split the composer's upload code into its own chunk | More infrastructure |
| A scroll handler running constantly | `IntersectionObserver` on a sentinel element to trigger the next page | None worth mentioning |
| Memory after a very long session | Keep a limited number of pages and drop the oldest | Scrolling far back refetches |
| Waiting at the end of the list | Request the next page before the user reaches the end | Some requests are wasted |

**How to prove it works:** LCP for the first load, INP for likes and typing, CLS for
image loading, measured from real users at the 75th percentile.

#### 8. Edge cases and quality

| Case | Behaviour |
|---|---|
| The feed is empty | A friendly empty state with a suggestion, such as people to follow |
| The first load fails | A full error state with Retry |
| Loading the next page fails | The posts already shown stay. An inline Retry appears at the end. |
| Slow network | Skeletons, then content. The composer and likes still respond at once. |
| Offline | Show the cached feed with an offline banner. Queue the post and send it later. |
| The same post from the stream and from a page | Deduplicated by id |
| A post is deleted | Removed from the cache on the `post_deleted` event |
| Very long text | Truncated with "Show more" |
| An image fails | A placeholder with the alt text |
| Back button | The feed and scroll position are restored from the cache |
| Double click on Like | Only one request is in flight |

- **Accessibility:** each post is an `<article>` with an accessible name. The list uses
  `role="feed"` with `aria-setsize` and `aria-posinset`, so the count is right even when
  virtualised. The "new posts" banner is a polite live region. Images have alt text.
  Everything works from the keyboard, and motion respects the user's setting.
- **Security:** post text is rendered as text, never as raw HTML. Links get safe
  attributes. The session is in an `httpOnly` cookie.
- **Monitoring:** JavaScript errors, API failure rate and latency, and Web Vitals, all
  tagged with the release version.

#### 9. Trade-offs to say aloud

| Decision | Chosen | Alternative | Why |
|---|---|---|---|
| Loading older posts | Infinite scroll | Pages with a "Load more" button | It suits browsing. A button is kept as an accessible fallback. |
| Pagination | Cursor | Offset | Stable while new posts arrive |
| Real-time channel | Server-Sent Events | WebSocket, polling | Data flows one way and SSE reconnects by itself. WebSocket if typing indicators are added. |
| Likes | Optimistic | Wait for the server | Feels instant. Needs a rollback path. |
| New posts | Buffer and banner | Insert immediately | Avoids moving content the user is reading |
| First render | Server-rendered | Client only | Faster first content. More infrastructure. |

**A two-minute summary**

"The feed page is split into a composer, a banner for new posts, and a virtualised list
of memoised post cards. Posts are server data, so they live in a query cache as a
cursor-paginated infinite list. The URL holds which feed is open, and drafts and
expanded states stay local. Likes and new posts are optimistic with a rollback. Real-time
events go into a buffer and a banner, so the list never jumps, and everything is
deduplicated by id. For performance I virtualise, reserve space for images and load them
lazily, and server-render the first page. I handle empty, error, slow and offline states
separately, and I would measure LCP, INP and CLS from real users to confirm it."

**Building blocks in this kit:** infinite scroll in [C4](../04-coding-questions.md),
optimistic updates in [C8](../04-coding-questions.md), virtualisation in
[R11](../02-react-hooks-state-performance.md), and server data in
[R10](../02-react-hooks-state-performance.md).

---

Next: [Design problems: real-time dashboard and cross-tab sync](02-design-problems.md)
