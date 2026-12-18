# Stage 4 — Coding questions (DSA for frontend interviews)

**Goal:** solve easy and medium problems in JavaScript by recognizing the pattern,
explaining a brute force, optimizing it, and writing clean code with complexity analysis.
Also handle the "frontend-flavored" coding problems that replace LeetCode at many companies.

## 1. What this round tests

| Signal | What the interviewer watches |
|---|---|
| Understanding | Did you clarify inputs, outputs, constraints and edge cases first? |
| Approach | Brute force stated, then a better idea with reasons |
| Code | Correct, readable names, small helpers, no clever one-liners that hide bugs |
| Verification | You dry-run with an example and test edge cases unprompted |
| Complexity | Time and space, and why |
| Communication | You think aloud and react well to hints |

Typical format: 45–60 minutes, one medium or two easy/medium problems.

## 2. The problem-solving routine (use it every time)

1. **Understand** — restate the problem. Ask: input size? sorted? duplicates? negative
   numbers? empty input? return format? Write 2 examples, including an edge case.
2. **Match a pattern** — use the table in §5.
3. **Brute force** — say it and its complexity, even if you won't code it.
4. **Optimize** — what repeated work can a Map/Set, sorting, two pointers or memo remove?
5. **Implement** — clean names, early returns, helper functions.
6. **Dry-run** — trace your example by hand, line by line.
7. **Edge cases + complexity** — empty, one element, all same, very large.

## 3. Big-O from basics

| Complexity | Name | Example | n = 1,000,000 feasible? |
|---|---|---|---|
| O(1) | Constant | Map lookup, array index | Yes |
| O(log n) | Logarithmic | Binary search | Yes |
| O(n) | Linear | One loop | Yes |
| O(n log n) | Linearithmic | Sorting | Yes |
| O(n²) | Quadratic | Nested loops over the same data | No (10¹² steps) |
| O(2ⁿ) | Exponential | All subsets | Only for n ≲ 20–25 |
| O(n!) | Factorial | All permutations | Only for n ≲ 10 |

Rules: drop constants (O(2n) → O(n)); add sequential steps, multiply nested ones;
count extra memory you allocate (space complexity), including recursion depth.

### JavaScript costs to remember

| Operation | Cost | Note |
|---|---|---|
| `push`, `pop`, index access | O(1) | |
| `shift`, `unshift`, `splice` at front | **O(n)** | Use an index pointer for queues |
| `includes`, `indexOf` | O(n) | Use a Set for repeated membership checks |
| `Map`/`Set` get/set/has | O(1) average | |
| `sort` | O(n log n) | Pass a comparator for numbers |
| `slice`, spread, `concat` | O(n) | Copies — avoid inside loops |
| String `+=` in a loop | Usually fine in V8 | Use `array.join` for very large builds |
| `Math.max(...arr)` | O(n) | Can overflow the call stack for huge arrays — use `reduce` |

```js
// 2D grid: every row must be a NEW array
const grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
// Bug: new Array(rows).fill(new Array(cols)) → every row is the same array
```

## 4. A min-heap (JavaScript has none built in)

```js
class MinHeap {
  #items = [];

  constructor(compare = (a, b) => a - b) {
    this.compare = compare;
  }

  get size() { return this.#items.length; }
  peek() { return this.#items[0]; }

  push(value) {
    const items = this.#items;
    items.push(value);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  pop() {
    const items = this.#items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && this.compare(items[left], items[smallest]) < 0) smallest = left;
        if (right < items.length && this.compare(items[right], items[smallest]) < 0) smallest = right;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}
```

## 5. Pattern recognition table

| Clue in the problem | Pattern |
|---|---|
| "Find pair/complement", "seen before", counting | **Hash map / set** |
| Sorted array, pair with a sum, palindrome, in-place compaction | **Two pointers** |
| Longest/shortest **contiguous** substring/subarray with a condition | **Sliding window** |
| Subarray sums, range queries | **Prefix sums** (+ hash map) |
| Matching brackets, undo, "next greater/smaller" | **Stack / monotonic stack** |
| Sorted data, "minimum value that works" | **Binary search** (on index or on the answer) |
| Overlapping ranges, meetings, calendars | **Sort + intervals** |
| All combinations/permutations/subsets | **Backtracking** |
| Trees, nested structures, DOM | **DFS / BFS** |
| Grid or network connectivity, shortest unweighted path | **Graph BFS/DFS** |
| Dependencies, build order, course prerequisites | **Topological sort** |
| Top-K, k-th largest, merge k sorted, scheduling | **Heap** (or bucket sort) |
| "Number of ways", "min cost", overlapping subproblems | **Dynamic programming** |
| Prefix lookups, autocomplete | **Trie** |

## 6. Patterns with worked solutions

### 6.1 Hash map — Two Sum, Group Anagrams

```js
function twoSum(nums, target) {
  const seen = new Map();                        // value → index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}
// O(n) time, O(n) space (brute force: O(n²) pairs)

function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = [...word].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}
// O(n · k log k) for n words of length k
```

### 6.2 Two pointers — Valid Palindrome

```js
function isPalindrome(s) {
  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  let left = 0;
  let right = clean.length - 1;
  while (left < right) {
    if (clean[left] !== clean[right]) return false;
    left++;
    right--;
  }
  return true;
}
// O(n) time, O(n) for the cleaned copy (O(1) if you skip characters in place)
```

### 6.3 Sliding window — Longest substring without repeating characters

```js
function lengthOfLongestSubstring(s) {
  const lastSeen = new Map();                    // char → last index
  let start = 0;
  let best = 0;
  for (let end = 0; end < s.length; end++) {
    const ch = s[end];
    if (lastSeen.has(ch) && lastSeen.get(ch) >= start) start = lastSeen.get(ch) + 1; // shrink
    lastSeen.set(ch, end);
    best = Math.max(best, end - start + 1);
  }
  return best;
}
// "abcabcbb" → 3. O(n) time, O(alphabet) space
```

Window template: expand `end` every step; shrink `start` while the window is invalid;
record the answer when valid.

### 6.4 Prefix sums — Subarray sum equals K

```js
function subarraySum(nums, k) {
  const seenSums = new Map([[0, 1]]);            // prefix sum → how many times seen
  let sum = 0;
  let count = 0;
  for (const n of nums) {
    sum += n;
    count += seenSums.get(sum - k) ?? 0;          // a previous prefix that leaves exactly k
    seenSums.set(sum, (seenSums.get(sum) ?? 0) + 1);
  }
  return count;
}
// Works with negatives (sliding window does not). O(n)
```

### 6.5 Stack — Valid Parentheses, Daily Temperatures (monotonic stack)

```js
function isValid(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of s) {
    if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}

function dailyTemperatures(temps) {
  const answer = new Array(temps.length).fill(0);
  const stack = [];                              // indices of days still waiting for a warmer day
  temps.forEach((t, i) => {
    while (stack.length && temps[stack.at(-1)] < t) {
      const j = stack.pop();
      answer[j] = i - j;
    }
    stack.push(i);
  });
  return answer;
}
// Each index is pushed and popped once → O(n)
```

### 6.6 Binary search — on an index and on the answer

```js
// First index with arr[i] >= target (works for "insert position", duplicates, etc.)
function lowerBound(arr, target) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Binary search on the answer: smallest eating speed to finish within `hours`
function minEatingSpeed(piles, hours) {
  let lo = 1;
  let hi = piles.reduce((max, p) => Math.max(max, p), 0);
  while (lo < hi) {
    const speed = (lo + hi) >>> 1;
    const needed = piles.reduce((h, p) => h + Math.ceil(p / speed), 0);
    if (needed <= hours) hi = speed;             // works → try slower
    else lo = speed + 1;                         // too slow → go faster
  }
  return lo;
}
```

### 6.7 Intervals — Merge Intervals

```js
function mergeIntervals(intervals) {
  const sorted = intervals.toSorted((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}
// [[1,3],[2,6],[8,10]] → [[1,6],[8,10]]. O(n log n)
```

### 6.8 Backtracking — Subsets, Permutations

```js
function subsets(nums) {
  const result = [];
  const current = [];
  (function backtrack(start) {
    result.push([...current]);
    for (let i = start; i < nums.length; i++) {
      current.push(nums[i]);                     // choose
      backtrack(i + 1);                          // explore
      current.pop();                             // un-choose
    }
  })(0);
  return result;
}

function permutations(nums) {
  const result = [];
  const current = [];
  const used = new Array(nums.length).fill(false);
  (function backtrack() {
    if (current.length === nums.length) {
      result.push([...current]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      current.push(nums[i]);
      backtrack();
      current.pop();
      used[i] = false;
    }
  })();
  return result;
}
```

### 6.9 Trees — DFS and BFS (and the DOM is a tree)

```js
const maxDepth = node => (node ? 1 + Math.max(maxDepth(node.left), maxDepth(node.right)) : 0);

function levelOrder(root) {
  if (!root) return [];
  const levels = [];
  let level = [root];
  while (level.length) {
    levels.push(level.map(node => node.val));
    level = level.flatMap(node => [node.left, node.right].filter(Boolean));
  }
  return levels;
}

// DOM: getElementsByClassName with an explicit stack (document order, excludes root)
function getByClassName(root, className) {
  const found = [];
  const stack = [...root.children].reverse();
  while (stack.length) {
    const el = stack.pop();
    if (el.classList.contains(className)) found.push(el);
    for (let i = el.children.length - 1; i >= 0; i--) stack.push(el.children[i]);
  }
  return found;
}

// Given two identical DOM trees and a node in A, find the same node in B
function findCorresponding(rootA, rootB, target) {
  const path = [];
  for (let node = target; node !== rootA; node = node.parentElement) {
    path.push([...node.parentElement.children].indexOf(node));
  }
  return path.reduceRight((node, index) => node.children[index], rootB);
}
```

### 6.10 Graphs — Number of Islands, build order (topological sort)

```js
function numIslands(grid) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const seen = Array.from({ length: rows }, () => new Array(cols).fill(false));
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let islands = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1' || seen[r][c]) continue;
      islands++;
      const queue = [[r, c]];
      seen[r][c] = true;
      for (let head = 0; head < queue.length; head++) {    // index pointer, not shift()
        const [y, x] = queue[head];
        for (const [dy, dx] of directions) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] === '1' && !seen[ny][nx]) {
            seen[ny][nx] = true;
            queue.push([ny, nx]);
          }
        }
      }
    }
  }
  return islands;
}

// Kahn's algorithm: install/build order for packages; throws on cycles
function buildOrder(deps) {
  const nodes = new Set([...Object.keys(deps), ...Object.values(deps).flat()]);
  const indegree = new Map([...nodes].map(n => [n, 0]));
  const dependents = new Map([...nodes].map(n => [n, []]));
  for (const [pkg, requires] of Object.entries(deps)) {
    for (const dep of requires) {
      indegree.set(pkg, indegree.get(pkg) + 1);
      dependents.get(dep).push(pkg);
    }
  }
  const queue = [...nodes].filter(n => indegree.get(n) === 0);
  const order = [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    order.push(node);
    for (const next of dependents.get(node)) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  if (order.length !== nodes.size) throw new Error('Cycle detected');
  return order;
}

buildOrder({ app: ['react', 'router'], router: ['react'], react: [] }); // ['react', 'router', 'app']
```

### 6.11 Top-K — bucket sort beats a heap here

```js
function topKFrequent(nums, k) {
  const freq = new Map();
  for (const n of nums) freq.set(n, (freq.get(n) ?? 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []); // index = frequency
  for (const [n, count] of freq) buckets[count].push(n);
  const result = [];
  for (let count = buckets.length - 1; count > 0 && result.length < k; count--) {
    result.push(...buckets[count]);
  }
  return result.slice(0, k);
}
// O(n). With a size-k MinHeap: O(n log k), better when values are streamed.
```

### 6.12 Dynamic programming — from recursion to a table

Steps: define the state → write the recurrence → base cases → order of computation →
optimize space.

```js
// Ways to climb n stairs taking 1 or 2 steps: f(n) = f(n-1) + f(n-2)
function climbStairs(n) {
  let twoBack = 1;   // f(0)
  let oneBack = 1;   // f(1)
  for (let i = 2; i <= n; i++) [twoBack, oneBack] = [oneBack, twoBack + oneBack];
  return oneBack;
}

// Minimum coins to make amount: dp[a] = min(dp[a - coin] + 1)
function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) dp[a] = Math.min(dp[a], dp[a - coin] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}
// O(amount · coins) time, O(amount) space
```

### 6.13 Trie — autocomplete

```js
class Trie {
  #root = { children: new Map(), isWord: false };

  insert(word) {
    let node = this.#root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, { children: new Map(), isWord: false });
      node = node.children.get(ch);
    }
    node.isWord = true;
  }

  suggest(prefix, limit = 5) {
    let node = this.#root;
    for (const ch of prefix) {
      node = node.children.get(ch);
      if (!node) return [];
    }
    const results = [];
    (function collect(current, path) {
      if (results.length >= limit) return;
      if (current.isWord) results.push(path);
      for (const [ch, child] of current.children) collect(child, path + ch);
    })(node, prefix);
    return results;
  }
}
```

### 6.14 Linked list — reverse

```js
function reverseList(head) {
  let prev = null;
  while (head) {
    const next = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}
```

## 7. Frontend-flavored coding problems

Many frontend loops replace LeetCode with practical data/DOM problems. Same routine applies.

```js
// Compare semantic-ish versions: 1 if a > b, -1 if a < b, 0 if equal
function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return Math.sign(diff);
  }
  return 0;
}
compareVersions('1.10.0', '1.9'); // 1 — string comparison would wrongly say -1

// Parse a query string; repeated keys become arrays
function parseQuery(query) {
  const result = Object.create(null);           // a "__proto__" key must not touch the prototype
  for (const [key, value] of new URLSearchParams(query)) {
    result[key] = Object.hasOwn(result, key) ? [].concat(result[key], value) : value;
  }
  return result;
}
parseQuery('?tag=js&tag=react&page=2'); // { tag: ['js', 'react'], page: '2' }

// Template rendering with dot paths
function renderTemplate(template, data) {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
    const value = path.split('.').reduce((obj, key) => obj?.[key], data);
    return value == null ? '' : String(value);
  });
}
renderTemplate('Hi {{ user.name }}, {{count}} items', { user: { name: 'Asha' }, count: 3 });
// Escape values before inserting the result as HTML

// Flat list with parentId → nested tree (comments, folders, org charts). O(n)
function buildTree(items) {
  const byId = new Map(items.map(item => [item.id, { ...item, children: [] }]));
  const roots = [];
  for (const node of byId.values()) {
    const parent = byId.get(node.parentId);
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}

// Run-length compression
function compress(s) {
  let out = '';
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j < s.length && s[j] === s[i]) j++;
    out += s[i] + (j - i);
    i = j;
  }
  return out;
}
compress('aaabbc'); // "a3b2c1"

// Split text into highlighted segments (safe to render — no innerHTML)
function highlight(text, query) {
  if (!query) return [{ text, match: false }];
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const parts = [];
  let i = 0;
  while (i < text.length) {
    const hit = lowerText.indexOf(lowerQuery, i);
    if (hit === -1) {
      parts.push({ text: text.slice(i), match: false });
      break;
    }
    if (hit > i) parts.push({ text: text.slice(i, hit), match: false });
    parts.push({ text: text.slice(hit, hit + query.length), match: true });
    i = hit + query.length;
  }
  return parts;
}
// React: parts.map((p, i) => p.match ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>)
```

More in this kit: flatten array/object, deep merge, `get`, LRU cache —
[notes 11](../notes/11-polyfills-and-utilities.md), [notes 06 §9](../notes/06-control-flow-and-collections.md#9-common-interview-snippets).

## 8. Practice list by pattern

Solve in order within each row. Titles match common problem sites.

| Pattern | Easy | Medium |
|---|---|---|
| Hash map | Two Sum, Valid Anagram, Contains Duplicate | Group Anagrams, Top K Frequent Elements, Longest Consecutive Sequence |
| Two pointers | Valid Palindrome, Merge Sorted Array, Move Zeroes | 3Sum, Container With Most Water |
| Sliding window | Best Time to Buy and Sell Stock | Longest Substring Without Repeating Characters, Longest Repeating Character Replacement, Permutation in String |
| Prefix sum | Running Sum of 1d Array | Subarray Sum Equals K, Product of Array Except Self |
| Stack | Valid Parentheses | Daily Temperatures, Min Stack, Evaluate Reverse Polish Notation |
| Binary search | Binary Search, Search Insert Position | Search in Rotated Sorted Array, Koko Eating Bananas |
| Intervals | Meeting Rooms | Merge Intervals, Insert Interval, Non-overlapping Intervals |
| Backtracking | — | Subsets, Permutations, Combination Sum, Generate Parentheses |
| Trees | Max Depth, Invert Binary Tree, Same Tree | Level Order Traversal, Validate BST, Lowest Common Ancestor |
| Graphs | Flood Fill | Number of Islands, Course Schedule, Rotting Oranges |
| Heap | Kth Largest Element in a Stream | K Closest Points, Task Scheduler |
| DP | Climbing Stairs, House Robber | Coin Change, Longest Increasing Subsequence, Word Break |
| Trie | — | Implement Trie, Design Add and Search Words |
| Linked list | Reverse Linked List, Merge Two Sorted Lists | Linked List Cycle, LRU Cache |
| Frontend-flavored | Compare versions, compress string, parse query | List → tree, DOM corresponding node, template render, highlight matches |

## 9. Mock format and self-scoring

Timebox: **25 minutes per medium** including clarification. Score each attempt 0–2:

| Area | 0 | 1 | 2 |
|---|---|---|---|
| Clarification | Started coding immediately | Some questions | Constraints + edge cases agreed |
| Approach | No plan | Jumped to optimal without reasoning | Brute force → optimized with reasons |
| Correctness | Fails examples | Passes main case | Passes edge cases |
| Code quality | Hard to read | Mostly clean | Clear names, helpers, no dead code |
| Verification | None | Ran one example | Dry-run + edge cases unprompted |
| Complexity | Missing/wrong | Time only | Time and space, justified |

A pass is 9+/12 on two different-pattern mediums in a row.

## 10. Common mistakes that lose points

- Coding before agreeing on the problem.
- Silent thinking for minutes — narrate options instead.
- `arr.sort()` on numbers; `shift()` inside a BFS loop on large inputs.
- Off-by-one in binary search (decide: `hi = length` or `length - 1` and stick to it).
- Mutating the input without saying so.
- Forgetting empty input, single element, duplicates, negatives.
- Wrong complexity for hidden costs (`slice`, `includes`, spread inside loops).

## 11. Exit gate — move to stage 5 when all are true

- [ ] I can name the pattern for a new problem within the first few minutes.
- [ ] Every row of §8: all Easy problems and at least two Mediums solved without hints.
- [ ] All §6 solutions re-written from memory once.
- [ ] All §7 frontend-flavored problems solved unaided.
- [ ] Three timed mocks scoring 9+/12 on the rubric.
- [ ] I can implement a min-heap from memory.

Previous: [Stage 3](stage-3-async-implementations.md) · Next: [Stage 5 — Component LLD](stage-5-component-lld.md)
