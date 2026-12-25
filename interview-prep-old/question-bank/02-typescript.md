# TypeScript — Question Bank (with answers)

## 1. Core

**Q: `interface` vs `type`.**
`interface` supports declaration merging and is idiomatic for object/class
shapes and public APIs. `type` can express unions, intersections, tuples,
mapped and conditional types; either can describe most object shapes. Follow
team conventions, not a universal preference. Interfaces extending interfaces
can be easier for the checker than large intersections; aliases do not inherently
make large unions faster. Conflicting intersection properties can become `never`.

**Q: `any` vs `unknown` vs `never`.**
`any` disables checking (avoid). `unknown` is the safe top type — you must
narrow before use. `never` is the bottom type — no value; the return type of a
function that always throws, and the result of an impossible narrowing.
Annotate a throwing API as `never` when that contract matters; a throwing
function declaration can otherwise infer `void`. `void` means callers should
not use a return value; it is not the same as "this function cannot return".

**Q: Exhaustiveness checking.**

```ts
type Action =
  | { type: 'add'; payload: number }
  | { type: 'reset' };

function reduce(a: Action) {
  switch (a.type) {
    case 'add': return a.payload;
    case 'reset': return 0;
    default: return assertNever(a);
  }
}
function assertNever(x: never): never {
  throw new Error(`Unhandled: ${JSON.stringify(x)}`);
}
```
Add a new variant and the compiler flags `assertNever(a)`. This is useful for
closed discriminated unions; it is not runtime validation of arbitrary actions.

**Q: `satisfies` vs type annotation.**

```ts
const config = { port: 8087, host: 'localhost' } satisfies Record<string, unknown>;
config.port.toFixed(); // inferred number; Record annotation would expose unknown
```
`satisfies` (TS 4.9+) checks assignability without replacing the expression's
type with the target type. Contextual typing can still affect inference; it
does not promise to retain every literal. `as const` keeps literal types and
readonly properties/tuples for literals, but neither freezes runtime values.
`as SomeType` asserts rather than validates; avoid using it to hide an error.

---

## 2. Generics

**Q: Constrained generic.**

```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map(i => i[key]);
}
```

**Q: Explain these utility types** (implement a few for practice):

```ts
type MyPartial<T>  = { [K in keyof T]?: T[K] };
type MyRequired<T> = { [K in keyof T]-?: T[K] };
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
type MyPick<T, K extends keyof T> = { [P in K]: T[P] };
type MyOmit<T, K extends keyof T> = MyPick<T, Exclude<keyof T, K>>;
type MyReturnType<T> = T extends (...a: any[]) => infer R ? R : never;
type MyAwaited<T> = T extends Promise<infer U> ? MyAwaited<U> : T;
type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;
type Nullable<T> = { [K in keyof T]: T[K] | null };
```
These are teaching versions, not exact standard-library replacements:
`MyOmit` restricts keys more than built-in `Omit`; `MyAwaited` omits general
thenables; `DeepPartial` needs a deliberate policy for functions, arrays and
built-ins. The `any[]` above matches function parameters in a conditional type;
it is not a recommendation to use `any` for application data. Use built-in
`Awaited`, `ReturnType`, `Parameters`, `Record`, `Pick` and `Omit` in normal code.

**Q: What is a distributive conditional type?**
A conditional over a naked type parameter distributes across union members:
`type NonNull<T> = T extends null | undefined ? never : T` applied to
`string | null` gives `string`. Wrap in a tuple `[T] extends [U]` to disable
distribution.

**Q: `infer`?**
Captures a type inside a conditional — `T extends Array<infer U> ? U : never`
extracts element types.

---

## 3. Narrowing

```ts
// typeof guard
if (typeof x === 'string') { /* x: string */ }

// instanceof
if (err instanceof HttpError) { /* ... */ }

// in operator: establish a non-null object first for unknown input
if (typeof x === 'object' && x !== null && 'amount' in x) { /* validate value next */ }

// user-defined type predicate
type Order = { orderId: string; amount: number };
function isOrder(v: unknown): v is Order {
  return typeof v === 'object' && v !== null
    && 'orderId' in v && typeof v.orderId === 'string'
    && 'amount' in v && typeof v.amount === 'number'
    && Number.isFinite(v.amount);
}

// assertion function
function assertDefined<T>(v: T): asserts v is NonNullable<T> {
  if (v == null) throw new Error('Expected value');
}
```
The guard checks every required field of this example `Order`; extend it when
the type changes. TypeScript trusts the predicate annotation, so an incomplete
guard can lie. `in` includes inherited properties; require own properties if the
boundary contract needs that. Prefer a schema for nested/untrusted payloads.
The snippets are independent; `HttpError` must be an actual runtime class, not
an interface. `instanceof` can be unreliable across realms or serialized data.

---

## 4. Typing React

```tsx
// props with children
type CardProps = React.PropsWithChildren<{ title: string; onClose?: () => void }>;

// borrow props from a DOM element
type ButtonProps = React.ComponentPropsWithoutRef<'button'> & { variant: 'primary' | 'ghost' };

// borrow props from another component
type Props = React.ComponentProps<typeof SomeComponent>;

// generic component
function List<T>({ items, getKey, render }: {
  items: T[]; getKey: (item: T) => React.Key; render: (item: T) => React.ReactNode;
}) {
  return <ul>{items.map(item => <li key={getKey(item)}>{render(item)}</li>)}</ul>;
}

// React 18: preserve the generic call signature across forwardRef
const GenericList = React.forwardRef(function GenericList<T>(
  props: { items: T[] },
  ref: React.Ref<HTMLUListElement>,
) {
  return <ul ref={ref} />;
}) as <T>(p: { items: T[] } & { ref?: React.Ref<HTMLUListElement> }) => React.ReactElement;

// event handlers
const onChange: React.ChangeEventHandler<HTMLInputElement> = e => {
  console.log(e.currentTarget.value);
};

// useRef: mutable vs DOM
const timer = React.useRef<number | null>(null);      // mutable box
const input = React.useRef<HTMLInputElement | null>(null); // DOM ref

// useReducer
type State = { count: number };
type Act = { type: 'inc' } | { type: 'set'; value: number };
const reducer: React.Reducer<State, Act> = (s, a) =>
  a.type === 'inc' ? { count: s.count + 1 } : { count: a.value };
```
React 18 typings distinguish mutable and readonly ref overloads; the explicit
`HTMLInputElement | null` above permits mutation. React 19 typings make refs
mutable and require an initial argument to `useRef`. In React 19, function
components can accept a typed `ref` prop directly; React 18 needs `forwardRef`
to receive React's special `ref`. Keep runtime and `@types/react` majors aligned.
The generic cast above is a narrow workaround, not proof an implementation is safe.

**Q: `ReactNode` vs `ReactElement`?** `ReactNode` describes renderable content
(including strings, numbers, empty values and collections); `ReactElement` is
the element object produced by JSX/`createElement`. `PropsWithChildren` makes
`children` optional; use an explicit required property if the API needs one.

---

## 5. Config & practice

**Q: Which `tsconfig` flags matter?**
`strict` (implies `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`),
`noUncheckedIndexedAccess` (array access yields `T | undefined` — catches real
bugs), `exactOptionalPropertyTypes`, `noImplicitOverride`, `isolatedModules`
(checks compatibility with per-file transpilers such as SWC/esbuild/Babel).
The latter flags are separate from `strict`. Transpilation does not replace
type-checking: run `tsc --noEmit` separately when the build only strips types.

**Q: Type vs runtime validation?**
Types vanish at runtime. Validate API boundaries with Zod/Valibot and infer the
static type from the schema — one source of truth:

```ts
const OrderSchema = z.object({ id: z.string(), amount: z.number() });
type Order = z.infer<typeof OrderSchema>;
```

**Q: How do you type a Redux Toolkit store?**

```ts
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
```

---

## 6. Commonly tested basics

**Q: Structural typing and excess properties?** Compatibility normally depends
on members, not a type's name. Fresh object literals get extra excess-property
checks; assigning through another variable is not an exact-object guarantee.

**Q: Union vs intersection?** `A | B` accepts either and requires narrowing to
use variant-only members; `A & B` requires both. Prefer a discriminant such as
`status: 'loading' | 'success' | 'error'` to model valid states explicitly.

**Q: Optional vs nullable?** With strict null checks, `name?: string` may be
absent and reads as `string | undefined`; `name: string | null` is required but
can be null. With `exactOptionalPropertyTypes`, an optional property does not
accept explicit `undefined` unless included. A non-null assertion `!` has no
runtime check. `readonly` is a compile-time, generally shallow restriction.

**Q: `keyof`, `typeof`, and indexed access?** `keyof T` is its key union;
type-position `typeof value` gets a value's static type; `T[K]` selects a
property type. A generic preserves relationships between inputs and outputs;
`any` discards them. Narrow caught `unknown` errors before reading `.message`.

## Exercises (optional stretch; prioritize the answers above)

1. Type a `deepGet(obj, 'a.b.c')` that infers the return type from the path string.
2. Write `type Paths<T>` producing all dot-notation key paths of a nested object.
3. Type an event-emitter so `emit('login', payload)` checks the payload against an event map.
4. Copy a small loosely-typed example into a scratch file and make it strict
  without assertions that merely hide errors. Do not change a work repo for practice.
