# Running the Drills

Open [the practice dashboard](../practice/index.html) in a browser for recall cards, self-ratings and a timebox. It works without an installation or server. The [final guide](../FINAL-REVISION.md) defines what to practise and how to judge readiness.

## Polyfills (Node only)

```powershell
Set-Location 'C:\Users\45341849\Pplus_Repos\interview-prep\drills'
node polyfills.js
```

The starter intentionally contains TODOs. Its 11 smoke checks distinguish incomplete work from failures; passing them does not establish every edge case. Add tests for your own implementation and compare with the reference only after attempting it.

Run the independent reference and recall-tool regressions from the kit root:

```powershell
Set-Location 'C:\Users\45341849\Pplus_Repos\interview-prep'
node --test drills/polyfills.test.cjs practice/questions.test.cjs practice/app.test.cjs
```

Verified on Node 24.15.0. The reference tests use Node's built-in test runner and mock timers. The utility suite checks the stated educational contracts, not full ECMAScript polyfill equivalence; the recall suite checks card metadata, filters, progress validation, scheduling and timer arithmetic. They do not certify your TODO implementations. A failed regression exits nonzero.

The reference module does not modify prototypes on import. If a drill needs prototype-style syntax, inspect and explicitly invoke its provided installation helper in an isolated exercise; never install these teaching methods into a production app.

To play with the reference implementations in a REPL:

```powershell
node -e "const p = require('./polyfills.solutions.js'); const c = new p.LRUCache(2); c.put('a',1); c.put('b',2); c.get('a'); c.put('c',3); console.log(c.get('b'));"
```

## Output prediction

Open `output-prediction.md`, write your answer, then verify:

```powershell
node -e "console.log(1); setTimeout(()=>console.log(2)); Promise.resolve().then(()=>console.log(3)); console.log(4);"
```

For React snippets, paste into the playground app below.

## React playground (one-time setup)

These files are exercises rather than an already scaffolded application. Use an existing React/TypeScript sandbox or create a separate scratch app; do not copy incomplete starters into work repositories.

```powershell
Set-Location 'C:\Users\45341849\Pplus_Repos\interview-prep'
npm create vite@latest playground -- --template react-ts
Set-Location playground
npm install
npm run dev
```

Then for each exercise:

1. Read its brief and agree the core scope; stretch goals are not mandatory in 60 minutes.
2. Copy the exercise folder, including adjacent helper imports, into your scratch source folder.
3. Import/render the starter through your app entry. A hook needs a demo component that calls it.
4. Start the dashboard timer and implement the TODOs without opening the solution.

For `04-toast-system`, wrap the app in `<ToastProvider>` in `src/main.tsx`.

See [machine-coding validation](../machine-coding/README.md) for the separate React validation harness and its dependency requirements. Type-checking a TODO starter only confirms its types, not implemented behavior. The autocomplete is the supplied full React reference; the other starters intentionally remain unfinished.

## Timer and self-assessment

Use the dashboard's independent timer (15, 45, 60 or 90 minutes), a phone clock, or an OS timer. Pause/reset deliberately; nothing is submitted when time ends. “Independent” on a recall card is your self-rating, not automatically assessed correctness.

## After every attempt

Fill in the machine-coding log in `../PLAN.md`:
- time taken
- did you finish the required list
- what broke and why

Repeat any problem you failed after 3 days, not immediately — spaced repetition
is what makes it stick.
