# System design notes

Back to the [main index](../README.md).

Questions from the interview experiences that are about designing a frontend system, not
about a language feature or one component. They are asked for experienced and senior
roles, usually as a whiteboard discussion with no code.

`[+N]` means the topic showed up N more times in the write-ups you collected.

## Start here

1. Read [D1: how to answer](01-how-to-answer-and-news-feed.md). The structure matters
   more than any single fact. One write-up describes failing the round by starting with
   code.
2. Work through [D2: the news feed](01-how-to-answer-and-news-feed.md) as a complete
   example, then try to reproduce it aloud with a timer.
3. Use the other pages as material for follow-up questions.

## All questions

### [How to answer, and a worked example](01-how-to-answer-and-news-feed.md)

| # | Question | Repeats |
|---|---|---|
| D1 | How to answer a frontend system design question | |
| D2 | Design a news feed like Twitter's | |

### [Design problems](02-design-problems.md)

| # | Question | Repeats |
|---|---|---|
| D3 | Design a frontend that handles real-time updates efficiently, such as a stock market dashboard | +1 |
| D4 | Keep state consistent across multiple browser tabs or devices | |

### [Architecture questions](03-architecture-questions.md)

| # | Question | Repeats |
|---|---|---|
| D5 | Architecting a large-scale frontend application, and structuring the codebase | +2 |
| D6 | Micro-frontends, Module Federation, and monolith vs micro-frontend trade-offs | +2 |
| D7 | Building a design system used by several teams | +1 |
| D8 | Managing state in a large application | +2 |
| D9 | Performance at scale and Core Web Vitals | +3 |
| D10 | Caching strategies on the frontend | +1 |
| D11 | Error monitoring and observability | +1 |
| D12 | Frontend security and sensitive data | +3 |
| D13 | Accessibility at scale | +1 |
| D14 | A CI/CD pipeline for frontend applications | |
| D15 | Testing strategy: unit, integration and end-to-end | |
| D16 | API integration and working with backend teams | |
| D17 | Cross-browser compatibility | +1 |
| D18 | SSR, SSG and Next.js | +1 |
| D19 | A complex system you built, and what makes a developer senior | |

### [More design problems](04-more-design-problems.md)

| # | Question | Repeats |
|---|---|---|
| D20 | Design a real-time collaborative text editor, like Google Docs | |
| D21 | Design a rate limiter for API calls in a single-page app | |
| D22 | Design a pagination system for infinite scrolling | +1 |
| D23 | Design a client-side state management system like Redux Toolkit | |
| D24 | Design an authentication flow with social login (OAuth, JWT) | |
| D25 | Design a real-time leaderboard for a gaming platform with millions of players | |
| D26 | Plan the migration of a legacy frontend codebase to a modern framework | |
| D27 | Design an e-commerce frontend for 1M+ users: scalability, routing, authentication, caching, performance | |

## Design questions answered on other pages

Some scenario questions are design questions in disguise. They are answered, with
working code, on the topic pages:

| Question | Where |
|---|---|
| One widget's API fails on a dashboard of four | [R37](../08-react-more.md) |
| A streaming response re-renders the chat on every token | [R35](../08-react-more.md) |
| A virtualised list where keyboard focus and screen readers break | [R36](../08-react-more.md) |
| A socket drops and every client reconnects and refetches together | [W12](../09-web-apis-and-production.md) |
| A user clicks Submit twice: where does the guarantee live? | [W11](../09-web-apis-and-production.md) |
| Push notifications and live notifications | [W8](../09-web-apis-and-production.md) |
| An API returns 1 lakh records | [W6](../09-web-apis-and-production.md) |
| A token refresh starts while six requests are in flight | [C7](../04-coding-questions.md) |
| Designing an authentication flow | [A9](../03-react-api-and-auth.md) |
| A reusable searchable dropdown | [C13](../10-coding-more.md) |
| A data table with 10,000 rows, sorting and filtering | [C19](../10-coding-more.md) |
| A dashboard where chart, notifications and fetches are independent | [R41](../11-react-effects-forms-and-scenarios.md) |
| Many users adding to a cart at the same time | [R42](../11-react-effects-forms-and-scenarios.md) |
| Many chat messages arriving at once | [J26](../06-javascript-more.md) |

## Practise these yourself

Use the structure from D1 on each. Fifteen minutes aloud is worth more than an hour of
reading.

| Design | Building blocks in this kit |
|---|---|
| Autocomplete or typeahead search | [C2](../04-coding-questions.md), [C13](../10-coding-more.md), [P8](../05-project-typescript-accessibility.md) |
| Chat application | [R35](../08-react-more.md), [W8](../09-web-apis-and-production.md), [W12](../09-web-apis-and-production.md) |
| Notification centre | [W8](../09-web-apis-and-production.md), [D4](02-design-problems.md) |
| Data table with 1 lakh rows | [W6](../09-web-apis-and-production.md), [R11](../02-react-hooks-state-performance.md), [R36](../08-react-more.md) |
| File explorer | [C16](../10-coding-more.md) |
| Dashboard with independent widgets | [R37](../08-react-more.md), [D3](02-design-problems.md) |
| Image gallery or feed | [D2](01-how-to-answer-and-news-feed.md), [C4](../04-coding-questions.md), [R27](../08-react-more.md) |

## More in this kit

- [System design question bank](../../question-bank/07-system-design.md)
- [Stage 8: system design, high level](../../stages/stage-8-system-design-hld.md)
- [Stage 9: senior decisions and deployment](../../stages/stage-9-senior-decisions-and-deployment.md)
- Notes: [architecture, patterns and state](../../notes/15-architecture-patterns-and-state.md),
  [monolith and micro-frontends](../../notes/18-monolith-and-micro-frontends.md),
  [build, deploy and scale](../../notes/19-build-deploy-and-scale.md)

## What was checked

- The `js` examples in [design problems](02-design-problems.md) and
  [more design problems](04-more-design-problems.md) were run in Node.
- TypeScript and configuration fragments were checked for syntax only.
- The webpack Module Federation configuration follows the webpack documentation and was
  not run here.
- These pages are structures for a discussion. Adapt every answer to what you have
  really built.
