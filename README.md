# React study guide

This repo is a study bench. The app shell is already running: React 19, TypeScript, Vite, and Tailwind 4. The welcome screen in `src/App.tsx` only proves the stack works. You replace it as you build.

The guide has two parts:

- **Part 1** is the React mental model, hooks, and the Notes app. Work through it in order.
- **Part 2** starts at [Part 2 — Application skills](#part-2--application-skills). It covers routing, server state, client state, forms, the API client, auth, and UI patterns. Every topic has a confirmed practice task and a "done when" check.

Do Part 1 through Wednesday before Part 2. The Part 2 app talks to [JSONPlaceholder](https://jsonplaceholder.typicode.com), so it does not depend on the Notes app being finished.

Read a section, type the example, then do that section's practice until every "done when" line is true.

Official reference for Part 1: [react.dev/learn](https://react.dev/learn). Part 2 links the library docs in each section.

## Assignment app: Task Desk

`src/` now holds the assignment app, a small task manager with sign-in, a protected route, a searchable and paginated table, and create and delete. It talks to a mock API. Architecture, decisions and the checklist mapping are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Demo login: `demo@example.com` / `password123`. The original welcome screen is in `src/legacy/StudyPlanApp.tsx`.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck, then production build |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |

`src/main.tsx` renders the app inside `<StrictMode>`. Leave that on. In development it mounts, unmounts, and remounts so missing effect cleanup shows up immediately. Production mounts once.

## Where files go

```text
src/
  main.tsx              entry: mounts <App> in Strict Mode
  App.tsx               start here, then replace this screen
  index.css             Tailwind import
  features/<name>/      one folder per exercise or product area
    components/         UI used only by that feature
    hooks/              hooks used only by that feature
    types.ts
  components/           UI shared by more than one feature
  hooks/                hooks shared by more than one feature
```

A file stays inside its feature until a second feature needs it. Shared folders are for that second use, not for everything.

Suggested exercise files:

```text
src/features/counter/Counter.tsx
src/features/todos/TodoList.tsx
src/features/form/SignupForm.tsx
src/features/posts/PostList.tsx
src/features/theme/ThemeProvider.tsx
src/features/cart/cartReducer.ts
src/features/notes/          the assignment
```

Point `App` at whichever exercise you are on. A `useState` screen switch is enough. Add a router only when you care about URLs.

---

## 1. The React mental model

React keeps a picture of the UI in JavaScript. Your components describe what should be on screen for the current data. React updates the DOM to match.

Four words that get mixed up:

| Word | Meaning |
| --- | --- |
| Render | React calls your component function and reads the UI description it returns |
| Commit | React updates the real DOM to match that description |
| State | Data React remembers between renders, for this component instance |
| Props | Arguments the parent passed in for this render |

A render is a function call. It is not automatically a DOM rewrite. If the description matches the previous one, the commit changes little or nothing.

### UI as a function of state

```tsx
function Counter() {
  const [count, setCount] = useState(0)

  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Count is {count}
    </button>
  )
}
```

`count` is the state. The button label is calculated from it. There is no second step that "goes and updates the label." The next render produces the next label, and React puts that text in the DOM.

Anything you can calculate from state and props belongs in the function body, in the render path. The Notes app search results are this kind of value: filter `notes` while rendering, and the list on screen is the result.

### One-way data flow

Data moves down. Parents pass props to children. Children ask for a change by calling a function the parent passed down. The parent owns the state, updates it, and the new render carries the new props.

```tsx
type Todo = { id: string; title: string; done: boolean }

type TodoItemProps = {
  todo: Todo
  onToggle: (id: string) => void
}

function TodoItem({ todo, onToggle }: TodoItemProps) {
  return (
    <li>
      <input
        type="checkbox"
        checked={todo.done}
        onChange={() => onToggle(todo.id)}
      />
      {todo.title}
    </li>
  )
}
```

`TodoItem` does not own the list and does not edit `todo`. It displays what it was given and reports "this id was toggled." The parent runs `setTodos(...)`.

Props are read-only for the child. Changing `todo.done = true` inside the child fights the model: the parent still holds the old data, and the next render overwrites the mutation.

### Reconciliation and keys

After a render, React compares the new element tree with the previous one. This comparison is reconciliation.

- Same component type in the same place: React updates that instance and keeps its state.
- Different type in that place: React unmounts the old instance and mounts a new one. State inside is reset.
- `key` changes: React treats it as a different instance, even when the component type is the same.

Keys tell React which list item is which across renders.

```tsx
<ul>
  {todos.map((todo) => (
    <TodoItem key={todo.id} todo={todo} onToggle={toggleTodo} />
  ))}
</ul>
```

Use a stable id from your data. An index key matches by position, so reordering, inserting, or deleting assigns the previous row's state to a different item. That shows up as the wrong input value, the wrong checkbox, or a focus jump.

Keys are also a reset tool outside lists. Rendering `<NoteEditor key={note.id} note={note} />` remounts the editor when you select another note, so draft state starts from that note. That is the simplest way to reset a form when the selected record changes.

### Re-render rules

A component function runs again when:

1. Its own state updates (`useState`, `useReducer`).
2. Its parent rendered again.
3. A context it reads updates.

Receiving "the same props as last time" does not by itself skip the child. The parent rendered, so the child renders too, then React compares the result. `React.memo` is the opt-out: it skips the child when props are shallowly equal.

Consequences you will meet in the Profiler assignment:

- State that changes on every keystroke should live in the component that displays that text. The rest of the tree then stays quiet.
- If the state has to live in a parent (a search box above a list), memoize the rows. The row props must be stable. A note object you did not copy is stable. An inline `onDelete={() => ...}` is a new function every render, so `memo` sees a prop change and the row renders anyway.
- A new render is cheap when the output matches. An unnecessary render becomes a problem when a large subtree does real work, or when you are trying to prove a Profiler recording.

Context readers re-render when that context's value changes, even if their parent did not. A theme toggle should update theme consumers. It should not be the same context as a value that changes on every keystroke.

### Immutability

React keeps the previous state and compares it with the next value you pass to the setter. The comparison is `Object.is`. If you mutate the existing object or array and pass the same reference back, React can bail out, and the screen stays stale.

Update by copying the level you changed:

```tsx
// add
setNotes([...notes, created])

// edit one field
setNotes(
  notes.map((note) =>
    note.id === id ? { ...note, title: nextTitle } : note,
  ),
)

// remove
setNotes(notes.filter((note) => note.id !== id))
```

The untouched note objects keep their references. That stability is what lets a memoized row skip rendering later.

Treat props and state as read-only everywhere, including inside effects and handlers. Copy, then set.

---

## 2. Components, JSX, and props

A component is a function whose name starts with a capital letter and whose return value describes UI. JSX is the syntax for that description. It compiles to `React.createElement` calls (the modern runtime does this for you; you do not import `React` just to write JSX).

### Expressions

Curly braces escape into JavaScript. Inside them you can put any expression: a variable, a call, a ternary, a template string. You cannot put a statement such as `if` or `for` directly inside the braces. Do that work above the `return`, or use an expression form.

```tsx
function Greeting({ name }: { name: string }) {
  const hour = new Date().getHours()
  const label = hour < 12 ? "Good morning" : "Good afternoon"

  return (
    <p>
      {label}, {name.trim() || "there"}.
    </p>
  )
}
```

### Conditionals

```tsx
{isLoading && <p>Loading notes…</p>}
{error ? <p role="alert">{error}</p> : <NoteList notes={notes} />}
```

`&&` renders the right-hand side when the left-hand side is truthy. Avoid it with numbers: `{count && <span>{count}</span>}` prints `0` when the count is zero, because `0` is rendered. Use a ternary or `count > 0 && ...` when the value might be `0`.

Returning early is the other form, and it keeps the main `return` readable:

```tsx
if (notes.length === 0) {
  return <p>No notes yet.</p>
}
```

### Fragments

A component returns one parent node. A fragment groups children without adding a DOM element:

```tsx
<>
  <h1>Notes</h1>
  <NoteList notes={notes} />
</>
```

Use `<Fragment key={id}>...</Fragment>` when the group itself is a list item that needs a key. The shorthand `<>` cannot take a key.

### Children

`children` is a prop: whatever you nest between the opening and closing tags.

```tsx
import type { ReactNode } from "react"

type PanelProps = {
  title: string
  children: ReactNode
}

function Panel({ title, children }: PanelProps) {
  return (
    <section className="rounded-xl border border-stone-200 p-4">
      <h2 className="font-medium">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  )
}
```

`ReactNode` allows elements, strings, numbers, fragments, and `null`. Use that for "whatever UI the caller wants to put here."

### Props and TypeScript

Define a named type when the props are reused or the component is non-trivial. Inline `{ title: string }` is fine for a tiny example.

```tsx
type Note = {
  id: string
  title: string
  body: string
  tags: string[]
  updatedAt: number
}

type NoteCardProps = {
  note: Note
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}
```

Patterns that cover most components:

- Optional prop: `placeholder?: string`. Default it in the parameter list: `{ placeholder = "Untitled" }`.
- A closed set of variants: `tone: "neutral" | "danger"`.
- Event handlers: `(id: string) => void`. Name them `onX` in the props and `handleX` inside the component that implements them.
- DOM events, when you type the handler yourself: `React.ChangeEvent<HTMLInputElement>`, `React.FormEvent<HTMLFormElement>`, `React.KeyboardEvent<HTMLTextAreaElement>`.
- `id` values are `string`. `crypto.randomUUID()` is a good source in this app.

This project's TypeScript config has `verbatimModuleSyntax` and `erasableSyntaxOnly`. Import types with `import type`. Use string unions, not `enum`.

Props describe the public contract. If a child needs five fields from a note, passing `note` is fine. If it needs one callback and a title, pass those. The goal is a component you can read without opening its parent.

### Composition vs inheritance

Build UI by nesting components and passing elements, not by subclassing a base `Button` or `Page`. React components are functions, and the useful reuse tools are children, props, and hooks.

```tsx
function Dialog({ children }: { children: ReactNode }) {
  return (
    <div role="dialog" aria-modal="true">
      {children}
    </div>
  )
}

<Dialog>
  <h2>Delete this note?</h2>
  <button type="button">Delete</button>
</Dialog>
```

The dialog does not know what it contains. Callers compose the contents. When two screens share behavior (load from `localStorage`, talk to a theme), share a hook. Inheritance copies both the UI and the behavior into a child class and makes the data flow harder to see.

### Lists and keys

Render arrays with `map`. Each element needs a `key` that is unique among its siblings and stable for the lifetime of that item.

```tsx
{notes.map((note) => (
  <NoteCard key={note.id} note={note} onEdit={editNote} onDelete={deleteNote} />
))}
```

The `key` is not a prop your component receives. It is an instruction to React. If the card also needs the id, pass it as a normal prop too.

---

## 3. State and events

### useState

`useState` returns the current value and a setter. The initial value is used on the first render only.

```tsx
const [title, setTitle] = useState("")
const [notes, setNotes] = useState<Note[]>([])
```

When the initial value is expensive or comes from `localStorage`, pass a function. React runs it once:

```tsx
const [notes, setNotes] = useState<Note[]>(() => {
  const stored = localStorage.getItem("notes")
  return stored ? (JSON.parse(stored) as Note[]) : []
})
```

Calling `setNotes(next)` schedules a render. The `notes` binding in the current function call does not change; it stays the value from this render. The next call sees the update.

#### Functional updates

If the next value depends on the previous one, use the function form:

```tsx
setCount((current) => current + 1)
```

Two plain updates in the same handler both read the `count` from this render:

```tsx
setCount(count + 1)
setCount(count + 1)
// one render later, count grew by 1
```

Two functional updates queue in order, so the second sees the result of the first and the count grows by 2. Use the functional form for toggles, counters, and list edits. It stays correct if the handler closes over an older snapshot.

#### Batching

Several setter calls in one event handler become one render. React 18 and later also batch updates that happen in promises, timeouts, and native event handlers. You do not need to group them by hand. One click that calls `setTitle` and `setError` paints once, with both updates.

### Events and synthetic events

JSX event props use camelCase and take a function: `onClick`, `onChange`, `onSubmit`, `onKeyDown`. React passes a synthetic event, a cross-browser wrapper around the native event.

```tsx
function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = event.currentTarget
  // form is the <form> element the handler is attached to
}
```

- `event.currentTarget` is the element the listener is on.
- `event.target` is the element that originated the event, which may be a child.
- `event.preventDefault()` stops the browser default (a form navigating away, a link following its href).

Event pooling is gone. You can read the event after an `await`. You still should not need to, because you can copy out the values you care about before the first await.

Pass the function. `onClick={handleClick}` runs it on click. `onClick={handleClick()}` runs it during render.

### Controlled vs uncontrolled forms

A controlled input's value lives in React state. The DOM shows whatever state says.

```tsx
const [title, setTitle] = useState("")

<input
  value={title}
  onChange={(event) => setTitle(event.target.value)}
/>
```

An uncontrolled input keeps its own text in the DOM. React reads it when it needs to, usually on submit.

```tsx
const titleRef = useRef<HTMLInputElement>(null)

<input ref={titleRef} defaultValue="" />
// later: titleRef.current?.value
```

Use a controlled input when the UI needs the value while the person is typing: search, a character count, a validation message, disabling a button. Use an uncontrolled input when you only need the value on submit and nothing else should re-render per keystroke.

`value` without `onChange` freezes the field. `defaultValue` sets the uncontrolled starting text and later state updates do not push new text in. Pick one mode per input.

### Lifting state up

When two components must agree, move the state to their closest common parent. Pass the value down as props and the updater down as a callback.

Search box and list: the query has to live above both, because the list is derived from the query and the notes. Editor draft text does not have to live there. The editor can own the draft and call `onSave(draft)` once, when the person saves. Typing then re-renders the editor, and the list is left alone.

### Derived state

If a value is fully determined by props or state you already have, compute it during render.

```tsx
const query = search.trim().toLowerCase()

const visibleNotes = notes.filter((note) => {
  const haystack = `${note.title} ${note.body} ${note.tags.join(" ")}`.toLowerCase()
  return haystack.includes(query)
})

const tagCounts = new Map<string, number>()
for (const note of notes) {
  for (const tag of note.tags) {
    tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
  }
}
```

Storing `visibleNotes` in a second `useState` and copying it across in an effect creates two sources of truth. They drift: a deleted note still appears, or a tag count lags by a render.

Model UI state as a small set of source values (`notes`, `search`, `selectedId`, `draft` inside the editor). Everything else is a calculation.

When a screen has several booleans that cannot all be true (`isLoading` and `error` and `data` at once), prefer one union so impossible combinations cannot be represented:

```tsx
type RequestState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: T }
```

---

## 4. Effects and refs

Effects are how a component synchronizes with something outside React: the network, `localStorage`, a subscription, the document title, focus. They run after the browser paints.

```tsx
useEffect(() => {
  document.title = notes.length === 0 ? "Notes" : `Notes (${notes.length})`
}, [notes.length])
```

### Dependencies

The dependency array lists every reactive value the effect reads: props, state, and values derived from them in the component body. The effect re-runs when one of them changes.

- No array: the effect runs after every render. That is rarely what you want.
- `[]`: the effect runs after the first mount (and again in Strict Mode development; see below).
- `[notes.length]`: the effect runs after mount and whenever that value changes.

React compares dependencies with `Object.is`. An object or function created during render is new every time, so an effect that depends on it runs every time. Move the object inside the effect, or stabilize it with `useMemo` / `useCallback` when it truly should be shared.

A stale effect is one that reads `notes` but does not list it. It keeps using the notes from the render that created it. List the dependency. If that makes the effect run too often, the fix is usually to restructure, not to silence the dependency.

### Cleanup

Return a function to undo whatever the effect did. React runs cleanup before the next time the effect runs, and again when the component unmounts.

```tsx
useEffect(() => {
  const controller = new AbortController()

  async function load() {
    try {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`)
      }
      const data = (await response.json()) as Post[]
      setState({ status: "success", data })
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      const message = error instanceof Error ? error.message : "Something went wrong"
      setState({ status: "error", message })
    }
  }

  load()
  return () => controller.abort()
}, [url])
```

Aborting means a slow response from the previous `url` cannot land in state after the person has moved on. It also covers unmount.

### Strict Mode double-invoke

In development, Strict Mode runs: mount, effect, cleanup, effect again. A well-behaved effect survives that. A fetch without abort can complete twice and set state twice. A subscription without an unsubscribe stacks listeners. Production does not double-invoke. Do not "fix" the double run by removing `StrictMode`. Fix the cleanup.

### You might not need an effect

Effects are an escape hatch. A lot of "sync A with B" code is derived state or an event in disguise.

| Need | Put it here |
| --- | --- |
| Filter, sort, count, format | During render |
| User clicked Save, Submit, Delete | The event handler |
| Reset draft state when `note.id` changes | `key={note.id}` on the editor |
| Fetch, write `localStorage`, subscribe, set `document.title`, move focus after a paint | An effect |

Focus is a real effect. During the click that opens the editor, the input is not in the DOM yet, so calling `.focus()` in the click handler does nothing. After paint, it exists:

```tsx
const titleRef = useRef<HTMLInputElement>(null)

useEffect(() => {
  titleRef.current?.focus()
}, [])
```

That effect's job is synchronization with the DOM, which is what effects are for.

### useRef

`useRef` returns an object `{ current: ... }` that React keeps for the life of the component. Writing to `current` does not cause a render.

DOM access:

```tsx
const titleRef = useRef<HTMLInputElement>(null)
// in JSX: <input ref={titleRef} />
// later: titleRef.current?.focus()
```

In React 19, `ref` is a normal prop. New components can accept `ref` in their props type without `forwardRef`. Older tutorials wrap the component in `forwardRef`; both work.

A mutable value that must survive renders and must not repaint the screen:

```tsx
const renders = useRef(0)
renders.current += 1
```

Use state when the screen depends on the value. Use a ref for the DOM node, a timer id, an abort controller, or a "latest value" a long-lived subscription should read. Do not read or write `ref.current` during render to decide what to display. That makes the render depend on something React is not tracking.

---

## 5. Advanced hooks and patterns

### useMemo and useCallback

```tsx
const visibleNotes = useMemo(
  () => notes.filter((note) => note.title.toLowerCase().includes(query)),
  [notes, query],
)

const handleDelete = useCallback((id: string) => {
  setNotes((current) => current.filter((note) => note.id !== id))
}, [])
```

`useMemo` caches a calculated value. `useCallback` caches a function. Both cache until a dependency changes.

They matter in two cases:

1. The calculation is actually expensive (large lists, heavy formatting) and the Profiler says it hurts.
2. You pass the value to a `React.memo` child, and you need the prop reference to stay the same so the child can skip rendering.

They do not matter for a handful of notes, or for a function that is only used inside the same component. Memoizing those adds code and comparison work. Measure, then add them at the boundary that showed up in the Profiler.

`memo` compares props with `Object.is` one level deep. A memoized `NoteCard` still re-renders if you pass `style={{ ... }}` or `onDelete={() => deleteNote(note.id)}` inline, because those are new every time. Pass the stable callback and the note object.

### useId

`useId` returns an id that is stable for this component instance and unique on the page. Use it to connect a label, an input, and an error message. Do not use it as a key for list data, and do not use it as a note id you save to `localStorage` (it is for accessibility wiring, and it is not a random uuid).

```tsx
const id = useId()
const titleId = `${id}-title`
const errorId = `${id}-title-error`

return (
  <>
    <label htmlFor={titleId}>Title</label>
    <input
      id={titleId}
      aria-invalid={titleError ? true : undefined}
      aria-describedby={titleError ? errorId : undefined}
      value={title}
      onChange={(event) => setTitle(event.target.value)}
    />
    {titleError && (
      <p id={errorId} role="alert">
        {titleError}
      </p>
    )}
  </>
)
```

### Custom hooks

A custom hook is a function whose name starts with `use` and that may call other hooks. It exists to reuse stateful logic, not to reuse JSX. If you are only sharing markup, make a component.

Rules, same as built-in hooks:

- Call hooks at the top level of the component or hook. No hooks inside `if`, loops, or nested functions.
- Call them in the same order every render. That order is how React matches each hook to its stored state.

```tsx
function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored ? (JSON.parse(stored) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue] as const
}
```

The lazy `useState` initializer reads storage once. The effect writes after each change. `as const` keeps the tuple so the setter stays a setter, not a generic array element.

For the Notes app the storage key stays constant. If `key` changes, this hook does not re-read the new key into state. That is fine here. Parsing JSON and asserting `T` trusts whatever was stored; for this weekend's same-origin app that is an acceptable shortcut. If parse data can be the wrong shape, validate it before returning.

A second hook, `useNotes`, can own create, edit, delete, and the derived visible list, and call `useLocalStorage` inside. Components then receive notes and callbacks and mostly render.

### Context

Context passes a value to any descendant without threading props through components that do not care. Theme and "who is logged in" are the usual fits. A value that changes on every keystroke is a poor fit, because every reader re-renders.

```tsx
import { createContext, useContext, useMemo, useState, type ReactNode } from "react"

type Theme = "light" | "dark"

type ThemeContextValue = {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light")

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      toggleTheme: () =>
        setTheme((current) => (current === "light" ? "dark" : "light")),
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) {
    throw new Error("useTheme must be used inside ThemeProvider")
  }
  return value
}
```

Memoize the value object. Without `useMemo`, the parent creates a new object every render, context sees a new value, and every consumer re-renders even when `theme` did not change.

Split contexts that change for different reasons. Theme and the shopping cart should be two providers. A cart update then leaves theme consumers alone.

React 19 also allows `<ThemeContext value={value}>` in place of `<ThemeContext.Provider>`, and the `use(ThemeContext)` hook as another way to read it. `useContext` remains the direct tool and matches older docs.

Apply the theme by putting a class on a wrapper (`className={theme === "dark" ? "bg-stone-950 text-stone-100" : "bg-stone-50 text-stone-900"}`) or on `document.documentElement` inside an effect. Tailwind's `dark:` variants work if a `dark` class sits on an ancestor and you configure the dark variant that way. For Friday, a wrapper class is enough and stays inside React.

### useReducer

`useReducer` is `useState` with the transitions written as a pure function. Reach for it when several fields update together, or when the same screen has many named actions (add, increment, remove, clear).

```tsx
type CartItem = {
  id: string
  name: string
  price: number
  qty: number
}

type CartAction =
  | { type: "add"; item: Omit<CartItem, "qty"> }
  | { type: "increment"; id: string }
  | { type: "remove"; id: string }
  | { type: "clear" }

function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "add": {
      const existing = state.find((item) => item.id === action.item.id)
      if (existing) {
        return state.map((item) =>
          item.id === action.item.id ? { ...item, qty: item.qty + 1 } : item,
        )
      }
      return [...state, { ...action.item, qty: 1 }]
    }
    case "increment":
      return state.map((item) =>
        item.id === action.id ? { ...item, qty: item.qty + 1 } : item,
      )
    case "remove":
      return state.filter((item) => item.id !== action.id)
    case "clear":
      return []
    default: {
      const unreachable: never = action
      return unreachable
    }
  }
}

const [cart, dispatch] = useReducer(cartReducer, [])
dispatch({ type: "add", item: { id: "pen", name: "Pen", price: 2 } })
```

The reducer is pure: same state and action in, same next state out, no `localStorage` and no fetching inside it. Side effects stay in the handler or an effect. The `never` check makes TypeScript fail the build if you add an action and forget a branch.

The Notes app can stay on `useState` if each update is a single list copy. Move to a reducer when create, edit, delete, and tag changes start to tangle.

### Error boundaries

An error boundary catches a render error in a child and shows fallback UI instead of an empty page. In React this is still a class component.

```tsx
import { Component, type ReactNode } from "react"

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (this.state.error) {
      return <p role="alert">Something went wrong. Reload and try again.</p>
    }
    return this.props.children
  }
}
```

Wrap a subtree:

```tsx
<ErrorBoundary>
  <NotesPage />
</ErrorBoundary>
```

Boundaries catch errors during render, in lifecycle methods, and in constructors below them. They do not catch errors in event handlers, in async code, or in the boundary itself. For a click handler, use `try/catch` and set error state. For a fetch, you already have the `status: "error"` branch.

`componentDidCatch(error, info)` is optional and is where you would log. This weekend, the fallback UI is the point.

---

## 6. Tooling and project setup

### React DevTools

Install the React Developer Tools browser extension. It adds two tabs.

**Components.** Inspect the tree, props, and hooks for the selected component. Use it to confirm which component owns a piece of state, and to edit a prop or state value live while you poke at a bug.

**Profiler.** This is required for the assignment.

1. Open the Profiler tab. In its settings, turn on "Record why each component rendered."
2. Click record, type into the note editor or the search box, stop.
3. In the flamegraph, colored bars rendered during that commit. Gray ones did not.
4. Select a bar to read why it rendered: state, hooks, context, or props.

What "no unnecessary re-renders while typing" means here:

- Typing in the editor updates the draft. The editor renders. Saved note cards stay gray.
- Keep the draft in the editor. On save, update the notes list once.
- Typing in search updates the query, so the page that holds the query renders. Wrap each card in `memo` and pass stable props (the same note object, a stable `onEdit` / `onDelete` from `useCallback` or a functional update that does not close over notes). Cards whose note is unchanged stay gray.
- Cards that leave the list because they no longer match the query unmount. That is necessary work, not a failed recording.

Take the screenshot from that recording, with the commit that happened while you typed selected, so the gray cards are visible.

### Project structure

Feature folders, as in [Where files go](#where-files-go). A 400-line `App.tsx` is Thursday's input, not the goal.

Split by responsibility:

| Piece | Owns |
| --- | --- |
| Page component | Layout and composition |
| Presentational components | Markup, given props |
| `useNotes` | List operations and derived search |
| `useLocalStorage` | Read and write one storage key |
| `types.ts` | `Note` and any action types |

A component is ready to extract when you can describe its props without saying "and also it reaches up and changes these other things."

### Styling

This cohort uses Tailwind. Classes live on the elements.

```tsx
<button
  type="button"
  className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
>
  Save
</button>
```

The Vite plugin is already registered, and `src/index.css` starts with `@import "tailwindcss"`. Use utilities from there. You do not need a `tailwind.config.js` for the defaults.

The other two options, so you can recognize them:

| Approach | How it works | When it fits |
| --- | --- | --- |
| CSS Modules | A `Card.module.css` file, imported as an object of class names. The bundler scopes the names. | A team that wants plain CSS files and no utility classes. |
| Tailwind | Utility classes in the markup, generated at build time. | This weekend, and most app UI where you want styling next to the element. |
| styled-components | Components created with CSS strings, styles injected at runtime. | An existing codebase already built that way. Extra runtime you do not need for the Notes app. |

Keep a small set of repeated class strings consistent (the same focus ring, the same radius). If a class string is copied more than a few times, a component such as `Button` is the right extraction. A CSS abstraction can wait.

### Component libraries

Write the Notes app markup yourself. The point is to feel state, focus, and Tailwind with no layer in between.

Use a library when the component has behavior you would otherwise get wrong: focus traps, typeahead, popovers, complex tables.

- **shadcn/ui** copies component source into your repo. You own it and style it with Tailwind. It fits a Tailwind app that needs an accessible dialog or menu and is willing to keep that source.
- **MUI** is a dependency with its own theme and components. It fits a product that wants a full Material system and faster assembly of dense admin UI.

Adding either one on Friday night hides the keyboard and styling work the assignment is grading. Learn them after the Notes app is yours.

---

## Day-wise practice

Part 1 practice is this Monday–Friday list. Part 2 has its own track, confirmed in [How you will practice](#how-you-will-practice) and again as a checklist at the end of this file.

Do these in `src/features/...` and render one at a time from `App`. Each day has a "done when" so you know you can stop.

### Monday — counter, then todos

Build `Counter` with increment, decrement, and reset. Increment and decrement use the functional updater.

Then build a todo list:

- The parent holds `Todo[]` with `{ id, title, done }`.
- An input adds a todo. Empty titles do nothing.
- `TodoItem` receives the todo plus `onToggle` and `onDelete`.
- Keys are ids, from `crypto.randomUUID()`.
- Toggle and delete copy the list immutably.

Done when you can explain which component owns the array, and why the item does not call `useState` for `done`.

### Tuesday — controlled form

One form, three fields: title (text), body (textarea), tag (text). Controlled. On submit:

- Title is required. Show "Title is required" under the field.
- Body is required.
- Wire the error with `useId`, `aria-invalid`, and `aria-describedby`.
- `preventDefault` on submit. Log or store the valid value, then clear the form.

Done when submitting empty fields shows both messages, and fixing a field clears that field's message on the next submit (or as they type, if you prefer live validation — pick one and stick to it).

### Wednesday — fetch, then clean up

Load a list from `https://jsonplaceholder.typicode.com/posts` on mount.

- Represent status as the `RequestState` union from section 3: loading, error, success.
- Show a loading message, then the titles, or an error message.
- Pass an `AbortSignal` and abort in the effect cleanup.
- Ignore `AbortError`.

Done when you can change nothing else and explain the Strict Mode double fetch: the first request is aborted, the second completes, and you do not set state from the aborted one.

### Thursday — split a large component

Write the Notes UI in one file first if you want the real experience: list, editor, search, tags, and handlers together. Let it get uncomfortable.

Then extract until the page component is mostly layout:

- Presentational pieces: list, card, editor, search field, tag row.
- `useLocalStorage`.
- `useNotes` (or similar) for create, update, delete, and the derived visible list.

Done when the page file no longer knows how a note is copied, and each extracted component takes props instead of reaching into the parent's variables.

### Friday — theme context and a cart reducer

`ThemeProvider` plus `useTheme`, as in section 5. A button toggles light and dark. Some child that does not receive a theme prop still changes appearance. Memoize the context value.

Separately, a tiny cart: `cartReducer` with add, increment, remove, and clear. The component dispatches. It does not hand-edit the array.

Done when you can point at the reducer and say it is a pure function, and when toggling the theme does not reset the cart.

---

## Assignment: Notes app

Build this in `src/features/notes/` and render it from `App`. It replaces the welcome screen when you are ready.

### Behavior

- Create a note with title, body, and one or more tags.
- Edit an existing note and save.
- Delete a note.
- Search by title, body, or tag. The visible list is derived during render.
- Filter or toggle tags you have already used.
- Persist the notes array in `localStorage` through `useLocalStorage` (or a hook of the same idea). Reload keeps the notes.
- Ids come from `crypto.randomUUID()`. Store `updatedAt` as a number (`Date.now()`) if you show "last edited."

```tsx
type Note = {
  id: string
  title: string
  body: string
  tags: string[]
  updatedAt: number
}
```

### Accessibility

- Every input has a `<label htmlFor>` (or an equivalent accessible name).
- Errors use `aria-invalid` and `aria-describedby`.
- Buttons have `type="button"` unless they submit a form.
- Focus styles stay visible. `focus-visible:outline` is enough; do not remove outlines without replacing them.
- Opening the editor moves focus to the title field.
- Escape in the editor cancels and returns focus to the control that opened it (keep that element in a ref).
- Delete and edit controls are real `<button>` elements, so Enter and Space work. A clickable `<div>` does not belong in the list.
- Saving from the body field: Ctrl+Enter or Cmd+Enter submits. Enter in the title field can submit too.

### Styling and types

- Tailwind only, for this assignment.
- TypeScript for every file. No `any`. Type the note, the props, and the storage hook's generic.
- Run `npm run build` and fix what the typechecker reports.

### Profiler screenshot

Record a commit while typing in the editor or the search box.

- Editor typing: the editor updates; saved cards stay gray because the draft state lives in the editor.
- Search typing: the search field updates; unchanged cards stay gray because they are wrapped in `memo` and their props are stable.

Attach that screenshot with the assignment. The gray rows are the evidence.

### A sane build order

1. Types, hard-coded notes, a list with keys.
2. Create, edit, delete in state, immutable updates.
3. Derived search and tags.
4. `useLocalStorage`, then move the logic into `useNotes`.
5. Labels, focus, Escape, keyboard submit.
6. Tailwind pass: layout, empty state, focus rings.
7. Profiler, then adjust where state lives or add `memo` only where the recording shows a wasted render.

### Empty, loading, and error

There is no network in the assignment. Still handle the empty states: no notes yet, and no notes match the search. Those are the branches a person actually hits. If `localStorage` contains invalid JSON, the hook's `catch` falls back to `[]` and the empty state shows.

---

<a id="part-2--application-skills"></a>

# Part 2 — Application skills

Part 2 turns the fundamentals into an application. You will build one small app, the **Posts desk**, and add one layer per practice. The public API is `https://jsonplaceholder.typicode.com`. It lets you read posts, and its writes echo back without saving. That limitation is useful: you will see the difference between a cache update and a real refetch.

Docs for this part:

- [React Router](https://reactrouter.com/)
- [TanStack Query](https://tanstack.com/query/latest)
- [Zustand](https://zustand.docs.pmnd.rs/)
- [Redux Toolkit](https://redux-toolkit.js.org/)
- [React Hook Form](https://react-hook-form.com/)
- [Zod](https://zod.dev/)
- [Axios](https://axios-http.com/)
- [TanStack Table](https://tanstack.com/table/latest)
- [react-i18next](https://react.i18next.com/)

## How you will practice

One sitting is one practice, P1 through P7. Finish the "done when" list before you install the next library.

1. Read the section once, without coding.
2. Install only the packages named in that practice.
3. Create the files the practice names. Type the example from the section into those files.
4. Change one thing on purpose: a path, a query key, a schema rule. Watch it fail. Put it back. That failure is the lesson.
5. Walk the "done when" list in the browser. The practice is finished when every line is true.
6. Run `npm run build` and fix the type errors.
7. Stop. The next practice starts from this app.

Use the URL bar, the Network tab, and React Query DevTools as your checkers. A green compile with a blank page is not done.

Suggested layout. Create folders as you reach them:

```text
src/
  app/
    router.tsx
    RootLayout.tsx
  features/
    posts/
      PostsPage.tsx
      PostPage.tsx
      postLoader.ts
      NewPostForm.tsx
    auth/
      LoginPage.tsx
      token.ts
    not-found/
      NotFoundPage.tsx
  lib/
    api.ts
    queryClient.ts
    i18n.ts
  components/
    ConfirmDialog.tsx
    Toast.tsx
.env                  local, gitignored
.env.example          committed, no secrets
```

Wire the router in `src/main.tsx` once P1 exists. Until then, Part 1 can keep rendering `<App />`.

```tsx
import { RouterProvider } from "react-router"
import { router } from "./app/router"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
```

---

## 1. Routing and navigation

React Router v7 decides which component tree matches the URL. In this cohort use **data mode**: route objects passed to `createBrowserRouter`, rendered with `RouterProvider`. Import from `react-router`.

Install when you start P1:

```bash
npm install react-router
```

### Routes, nested layouts, params

A parent route renders the shared chrome and an `<Outlet />`. Child routes render inside that outlet. The parent stays mounted while the child changes, so the nav does not remount on every click.

```tsx
import {
  createBrowserRouter,
  Link,
  NavLink,
  Outlet,
  RouterProvider,
  useParams,
} from "react-router"

function RootLayout() {
  return (
    <div>
      <nav>
        <NavLink to="/posts">Posts</NavLink>
        <NavLink to="/saved">Saved</NavLink>
      </nav>
      <Outlet />
    </div>
  )
}

function PostPage() {
  const { postId } = useParams()
  return <h1>Post {postId}</h1>
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: Home },
      { path: "posts", Component: PostsPage },
      { path: "posts/:postId", Component: PostPage },
    ],
  },
])
```

`index: true` is the child that renders at the parent's path exactly. `posts/:postId` puts the dynamic segment in `useParams()`.

`Link` navigates without a full page reload. `NavLink` is the same, and it knows when it is active so you can style the current item. `useNavigate()` is for navigation that happens after code runs, such as a successful login.

### Loaders, actions, and navigation

A `loader` runs when the route matches, before the page renders. The page reads the result with `useLoaderData()`. An `action` runs on a submit from `<Form method="post">`. After a successful action, React Router revalidates the loaders on the page.

```tsx
import { Form, useLoaderData, type LoaderFunctionArgs } from "react-router"

type Post = { id: number; title: string; body: string }

export async function postLoader({ params }: LoaderFunctionArgs) {
  const response = await fetch(
    `https://jsonplaceholder.typicode.com/posts/${params.postId}`,
  )
  if (response.status === 404) {
    throw new Response("Post not found", { status: 404 })
  }
  if (!response.ok) {
    throw new Response("Could not load post", { status: response.status })
  }
  return (await response.json()) as Post
}

function PostPage() {
  const post = useLoaderData() as Post
  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.body}</p>
    </article>
  )
}
```

`useNavigation().state` is `"idle"`, `"loading"`, or `"submitting"`. Use it for a thin "working" indicator in the layout. The indicator belongs to navigation, which is a different idea from a query's `isPending`.

From P2 onward, the loader should ask TanStack Query for the data instead of fetching a second copy:

```tsx
export function postLoader({ params }: LoaderFunctionArgs) {
  const id = params.postId
  if (!id) throw new Response("Missing id", { status: 400 })
  return queryClient.ensureQueryData({
    queryKey: ["posts", "detail", id],
    queryFn: () => getPost(id),
  })
}
```

The router starts the request at navigation time. Query owns the cache. The page can keep using `useQuery` with the same key and find the data already there.

### Protected routes and 404 handling

A protected page checks access in its `loader` and redirects before the page renders.

```tsx
import { redirect, type LoaderFunctionArgs } from "react-router"

export function requireToken({ request }: LoaderFunctionArgs) {
  if (!getAccessToken()) {
    const from = new URL(request.url).pathname
    throw redirect(`/login?from=${encodeURIComponent(from)}`)
  }
  return null
}
```

Put that loader on `/saved` or `/posts/new`. The login page reads `from` and navigates there after a successful login.

Two different "not found" cases:

| URL | What happens |
| --- | --- |
| `/no-such-page` | No route matches. A child route `{ path: "*", Component: NotFoundPage }` renders inside the layout. |
| `/posts/999999` | The route matches, the loader throws a 404 `Response`. `errorElement` on the parent renders. |

```tsx
{
  path: "/",
  Component: RootLayout,
  errorElement: <RouteError />,
  children: [
    { path: "*", Component: NotFoundPage },
  ],
}
```

`useRouteError()` inside `RouteError` gives you the thrown response. Keep the splat inside the layout so the nav is still there.

### Code splitting with lazy and Suspense

`React.lazy` loads a component the first time it is rendered. It needs a `<Suspense fallback>` above it, because the first render has to wait.

```tsx
import { lazy, Suspense } from "react"

const AboutPanel = lazy(() => import("./AboutPanel"))

function Home() {
  return (
    <Suspense fallback={<p>Loading about…</p>}>
      <AboutPanel />
    </Suspense>
  )
}
```

The lazy module needs a default export: `export default function AboutPanel`.

Route-level splitting is the other tool. `path` stays eager so the router can match. `lazy` loads the component (and later the loader) only when the route is visited. The data router waits for that module. You do not wrap `RouterProvider` in `Suspense` for this form.

```tsx
{
  path: "posts",
  lazy: async () => {
    const mod = await import("../features/posts/PostsPage")
    return { Component: mod.PostsPage }
  },
}
```

Use `React.lazy` plus `Suspense` for a heavy widget inside a page. Use route `lazy` for a whole page. Check the Network tab: the posts chunk appears when you first open `/posts`, not on first load of `/`.

### Practice P1 — Routing

Build the shell of the Posts desk.

Files:

- `src/app/router.tsx`
- `src/app/RootLayout.tsx`
- `src/features/posts/PostsPage.tsx`
- `src/features/posts/PostPage.tsx`
- `src/features/posts/postLoader.ts`
- `src/features/not-found/NotFoundPage.tsx`
- `src/features/auth/LoginPage.tsx` (a placeholder is enough this sitting)

Routes:

| URL | Page |
| --- | --- |
| `/` | Home, with a link to `/posts` |
| `/posts` | A list of post titles, each linking to `/posts/:postId` |
| `/posts/:postId` | One post, loaded by `postLoader` |
| `/saved` | Placeholder. Loader redirects to `/login` until P6 has a token |
| `/login` | Placeholder that says "login arrives in P6" |
| anything else | `NotFoundPage` inside the layout |

Steps:

1. Render titles from a `fetch` inside the posts loader, or a temporary fetch in the page. P2 replaces this with TanStack Query.
2. Make `/posts` a route `lazy` import.
3. Put one `React.lazy` panel on the home page, behind `Suspense`.
4. Show `useNavigation().state` in the layout while a post is loading.

Done when:

- Refreshing on `/posts/1` still shows that post.
- `/posts/999999` shows the route error, not a blank page.
- `/nope` shows the 404 page, and the nav is still visible.
- Visiting `/saved` lands on `/login`.
- The Network tab loads the posts chunk when you open `/posts`, not before.

---

## 2. Server state

Server state is data that lives on the server. The screen holds a cache of it. The cache can be stale, in flight, or wrong, and something has to refetch it. TanStack Query is that cache.

Client state is everything else: which row is selected, whether the sidebar is open, the text in a form that has not been submitted. `useState` and, later, Zustand own that.

Install when you start P2:

```bash
npm install @tanstack/react-query @tanstack/react-query-devtools
```

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 2 },
    mutations: { retry: 0 },
  },
})

// Wrap <RouterProvider> with <QueryClientProvider client={queryClient}>
// Render <ReactQueryDevtools initialIsOpen={false} /> next to it.
```

Export this same `queryClient` from `src/lib/queryClient.ts` so loaders can call `ensureQueryData`.

`staleTime` is how long cached data is treated as fresh. The default is `0`, so every new mount refetches. Thirty seconds is a reasonable start for this API. `retry: 2` retries a failed read. Mutations stay at `retry: 0` because a create request may have succeeded even when the response was lost.

### Queries, mutations, and cache keys

The query key is the cache address. Same key, same cache entry. Put every value that changes the result into the key.

```tsx
import { useQuery } from "@tanstack/react-query"

export const postKeys = {
  all: ["posts"] as const,
  list: (page: number) => [...postKeys.all, "list", page] as const,
  detail: (id: string) => [...postKeys.all, "detail", id] as const,
}

export function usePost(id: string) {
  return useQuery({
    queryKey: postKeys.detail(id),
    queryFn: ({ signal }) => getPost(id, signal),
  })
}
```

`queryFn` receives an `AbortSignal`. Pass it to `fetch` or Axios so a query that unmounts cancels the request. Query already dedupes two components asking for the same key.

States you will branch on:

| Status | Meaning | UI |
| --- | --- | --- |
| `isPending` | No data yet | Skeleton |
| `isError` | The query failed and nothing is cached | Error message and a retry button (`refetch`) |
| `isSuccess` and an empty list | The server answered with nothing | Empty state |
| `isFetching` while data exists | A background refetch | Keep the list, show a quiet indicator |

A mutation sends a write. It does not update the cache until you tell it to.

```tsx
const createPost = useMutation({
  mutationFn: (input: { title: string; body: string }) => postPost(input),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: postKeys.all })
  },
})
```

### Cache invalidation and optimistic updates

**Invalidation** marks queries stale and refetches the ones on screen. Use it after a write when the server is the source of truth. `postKeys.all` matches every key that starts with `["posts"]`, so the list and the open detail both refresh. A narrower key refreshes less.

**Optimistic updates** change the cache before the server answers, then roll back if the request fails.

```tsx
const pinPost = useMutation({
  mutationFn: async (id: number) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    return id
  },
  onMutate: async (id) => {
    await queryClient.cancelQueries({ queryKey: postKeys.all })
    const previous = queryClient.getQueriesData<Post[]>({ queryKey: postKeys.all })
    queryClient.setQueriesData<Post[]>({ queryKey: postKeys.all }, (current) =>
      current?.map((post) =>
        post.id === id ? { ...post, title: `Pinned: ${post.title}` } : post,
      ),
    )
    return { previous }
  },
  onError: (_error, _id, context) => {
    context?.previous.forEach(([key, data]) => {
      queryClient.setQueryData(key, data)
    })
  },
})
```

`cancelQueries` matters. A refetch that was already running would land after your optimistic write and overwrite it. JSONPlaceholder will not store a pin. Skip `invalidateQueries` on this mutation, or the refetch will wipe the pin. That is the point of the exercise.

JSONPlaceholder also echoes a `POST /posts` and then forgets it. If you invalidate after create, the new row appears and then disappears when the list refetches. Watch that happen once, and you understand invalidation.

### Pagination and infinite queries

Page pagination keeps one page in the cache per key. Put the page in the URL so refresh and sharing work.

```tsx
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"

const [params, setParams] = useSearchParams()
const page = Number(params.get("page") ?? "1")

const posts = useQuery({
  queryKey: postKeys.list(page),
  queryFn: () => getPostsPage(page),
  placeholderData: keepPreviousData,
})
```

`placeholderData: keepPreviousData` holds the previous page on screen while the next page loads, so the table does not flash empty. JSONPlaceholder accepts `?_page=1&_limit=10` and returns the total in the `x-total-count` header.

An infinite query accumulates pages in one cache entry. Use it for "load more", not for a page-number table.

```tsx
import { useInfiniteQuery } from "@tanstack/react-query"

const feed = useInfiniteQuery({
  queryKey: [...postKeys.all, "feed"],
  queryFn: ({ pageParam }) => getPostsPage(pageParam),
  initialPageParam: 1,
  getNextPageParam: (lastPage, _pages, lastPageParam) =>
    lastPage.items.length === 0 ? undefined : lastPageParam + 1,
})
```

`data.pages` is the pages fetched so far. `fetchNextPage` asks for the next one. `hasNextPage` is true while `getNextPageParam` returns a value.

### TanStack Query DevTools

`<ReactQueryDevtools />` adds a floating panel. Open it and you can see each query key, its status, its data, and a button to refetch or invalidate. When a list fails to update, look here before you add another `useEffect`.

### Server state vs client state

| Question | Owner |
| --- | --- |
| Would a refetch from the API be allowed to replace this value? | TanStack Query |
| Is it only true on this screen, for this user, right now? | `useState`, or Zustand if another route must see it |
| Is it the draft of a form that has not been saved? | React Hook Form |
| Is it "which post id is in the URL"? | The router |

The posts array does not go in Zustand. The current page number can live in the URL. "Sidebar open" is client state.

### Practice P2 — Server state

Replace the P1 fetches with Query. Keep the loaders, and make them call `ensureQueryData` with the same keys the hooks use.

Files:

- `src/lib/queryClient.ts`
- `src/features/posts/postKeys.ts`
- `src/features/posts/api.ts` (plain `fetch` is fine until P5)
- `src/features/posts/usePosts.ts`

Steps:

1. List query at `/posts?page=1`, 10 per page, `keepPreviousData`.
2. Detail query at `/posts/:postId`, key includes the id.
3. Create mutation that `POST`s a post and invalidates `postKeys.all`.
4. A pin button that optimistically prefixes the title and rolls back if you force the mutation to throw.
5. A `/posts/feed` route, or a second view, using `useInfiniteQuery` and a Load more button.
6. Leave the DevTools mounted.

Done when:

- DevTools shows `["posts", "list", 1]` and `["posts", "detail", "1"]` as different entries.
- Changing page keeps the old rows visible until the next page arrives.
- After create, the list refetches, and you can explain why the created post does not stay (the API does not store it).
- Forcing the pin mutation to fail restores the previous titles.
- You can point at one value and say "server" or "client" without hesitating.

---

## 3. Client state

Zustand holds client state outside the React tree. A component subscribes to the slice it reads. Updating the sidebar does not rerender the posts table if the table did not select the sidebar.

Install when you start P3:

```bash
npm install zustand
```

### Stores, slices, and persistence

```tsx
import { create } from "zustand"
import { persist } from "zustand/middleware"

type UiSlice = {
  sidebarOpen: boolean
  toggleSidebar: () => void
}

type PreferenceSlice = {
  density: "comfortable" | "compact"
  setDensity: (density: "comfortable" | "compact") => void
}

type DeskState = UiSlice & PreferenceSlice

export const useDeskStore = create<DeskState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      toggleSidebar: () =>
        set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      density: "comfortable",
      setDensity: (density) => set({ density }),
    }),
    {
      name: "desk-ui",
      partialize: (state) => ({
        sidebarOpen: state.sidebarOpen,
        density: state.density,
      }),
    },
  ),
)
```

The two types are the slices. One `create` call merges them. `partialize` chooses what is written to `localStorage`. Leave tokens and server data out of it.

Select a field. Subscribing to the whole store rerenders the component on every change.

```tsx
const sidebarOpen = useDeskStore((state) => state.sidebarOpen)
const toggleSidebar = useDeskStore((state) => state.toggleSidebar)
```

### Redux Toolkit, as awareness

Redux Toolkit is the current way to write Redux. `createSlice` generates actions and a reducer. Immer lets the reducer look like it mutates state. RTK Query is a server cache that lives inside the Redux store, overlapping TanStack Query.

```tsx
import { createSlice, configureStore } from "@reduxjs/toolkit"

const uiSlice = createSlice({
  name: "ui",
  initialState: { sidebarOpen: true },
  reducers: {
    toggled(state) {
      state.sidebarOpen = !state.sidebarOpen
    },
  },
})

const store = configureStore({ reducer: { ui: uiSlice.reducer } })
```

You do not install Redux for the Posts desk. Read that snippet until you can say what `toggled` becomes: an action creator, and a reducer case.

RTK Query would look like a `createApi` with `endpoints` and generated hooks (`useGetPostsQuery`). Reach for it when the team has standardized on Redux and wants the server cache in that same store. On this track, TanStack Query already owns server state.

### When to use which

| Need | Use |
| --- | --- |
| API data, cache, refetch, pagination, optimistic writes | TanStack Query |
| Shared UI state in a small or medium app: sidebar, density, toast queue | Zustand |
| A large client-state domain, time-travel debugging, or a team already on Redux | Redux Toolkit |
| Server cache inside an existing Redux app | RTK Query |
| A value that changes rarely and is mostly read, such as the Part 1 theme | Context is enough |

If you are about to copy the posts array into a store "so every page can see it", stop and use a query key instead.

### Practice P3 — Client state

Add a desk store and use it from the layout and the posts page.

Steps:

1. Persist `sidebarOpen` and `density`.
2. The layout reads the sidebar flag. The posts list uses density only to change spacing.
3. Keep the posts array in Query.
4. At the bottom of the store file, write five lines in your own words: when you would pick Zustand, when you would pick Redux Toolkit, and why the posts are in neither.

Done when:

- A reload keeps the sidebar and the density.
- Toggling the sidebar does not refetch posts (watch the Network tab).
- You can explain the five lines without reading them aloud from the docs.

---

## 4. Forms and validation

React Hook Form tracks field state outside the React render path, so typing does not rerender the whole page. Zod describes the valid shape. `@hookform/resolvers` connects them. The schema is the source of truth, and `z.infer` gives you the TypeScript type.

Install when you start P4:

```bash
npm install react-hook-form zod @hookform/resolvers
```

```tsx
import { useFieldArray, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Body is required"),
  tags: z
    .array(z.object({ name: z.string().min(1, "Tag is required") }))
    .min(1, "Add one tag"),
})

type NewPostValues = z.infer<typeof schema>

const form = useForm<NewPostValues>({
  resolver: zodResolver(schema),
  defaultValues: { title: "", body: "", tags: [{ name: "" }] },
})
```

Show errors from `form.formState.errors.title?.message`. Wire `aria-invalid` and `aria-describedby` the same way Part 1 did. Register the input with `{...form.register("title")}`.

### Field arrays

`useFieldArray` manages a list of fields. The React key is `field.id`, the id Hook Form generates. It is not the tag text.

```tsx
const tags = useFieldArray({ control: form.control, name: "tags" })

tags.fields.map((field, index) => (
  <div key={field.id}>
    <input {...form.register(`tags.${index}.name`)} />
    <button type="button" onClick={() => tags.remove(index)}>
      Remove
    </button>
  </div>
))
```

`tags.append({ name: "" })` adds a row.

### Asynchronous validation

A Zod `.refine` can be async. The resolver waits for it. Use it when the rule needs a delay or a request, such as "this title is reserved".

```tsx
title: z
  .string()
  .min(1, "Title is required")
  .refine(async (title) => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    return title.trim().toLowerCase() !== "admin"
  }, "That title is reserved"),
```

While it runs, `form.formState.isValidating` is true. Show that next to the field so the wait is visible.

### File inputs

A file input stays uncontrolled. Hook Form reads the `FileList` from the DOM. Check size and type in the schema. The `accept` attribute is a hint to the file picker, not a guarantee.

```tsx
attachment: z
  .custom<FileList | undefined>()
  .refine(
    (files) => !files || files.length === 0 || files[0].size < 1_000_000,
    "File must be under 1 MB",
  ),

<input type="file" accept="image/*" {...form.register("attachment")} />
```

You do not have to upload the file for this practice. Submitting the name and size in the mutation payload is enough.

### Practice P4 — Forms

Build `/posts/new`.

Files: `src/features/posts/NewPostForm.tsx`, and a route that renders it.

Steps:

1. Fields: title, body, a tags field array, an optional image file.
2. Empty submit shows an error under each invalid field.
3. The title `"admin"` fails after the short delay.
4. Valid submit calls the create mutation from P2, then navigates to `/posts`.

Done when:

- You can add and remove tag rows, and the remaining input keeps the text you typed.
- A 2 MB file fails the schema and a small file passes.
- The page does not call `useState` for each keystroke.
- `npm run build` is happy with `z.infer` as the form type. No `any`.

---

## 5. API integration

One Axios instance is the only thing that knows the base URL, the timeout, and the auth header. Queries and mutations call it. They deal with your error shape, not with Axios internals.

Install when you start P5:

```bash
npm install axios
```

### Instance, interceptors, and the base URL

Create `.env` in the project root:

```bash
VITE_API_URL=https://jsonplaceholder.typicode.com
```

Copy that line into `.env.example` and commit the example. `.env` stays local. Vite only exposes variables that start with `VITE_`. Restart the dev server after changing it.

Augment the type in `src/env.d.ts`:

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
}
```

```ts
import axios from "axios"

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10_000,
})

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
```

### Error normalisation

Callers should see one shape. Map Axios errors at the boundary.

```ts
export type ApiError = { status: number; message: string }

export function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : error.message
    return { status: error.response?.status ?? 0, message }
  }
  return { status: 0, message: "Unexpected error" }
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeError(error)),
)
```

A query then does `catch (error) { const apiError = error as ApiError }` or, cleaner, checks `"status" in error`. Throw `ApiError` from `getPosts` so `query.error` is already that shape.

### Retry strategies

Reads and writes retry differently.

| Request | Retry | Why |
| --- | --- | --- |
| `GET` list or detail | Query `retry: 2` | A blip can succeed the second time, and the request is safe to repeat |
| `POST` create | `retry: 0` | The server may have created the row even though the response never arrived |
| 404 | Do not retry | The resource is missing. Retrying will miss again |

Query's `retry` can be a function: `(failureCount, error) => failureCount < 2 && error.status !== 404`. Use that once errors are normalised. An Axios retry plugin would retry under the cache and hide the failure from DevTools. Keep retries in Query, where you can see them.

### Practice P5 — API client

Move every `fetch` in `src/features/posts` onto `api`.

Steps:

1. `getPostsPage`, `getPost`, and `createPost` use the instance.
2. The request interceptor adds `Authorization` when a memory token exists. A hardcoded `"demo-token"` in `token.ts` is enough until P6.
3. A failed request surfaces `ApiError.message` on the page.
4. The list query retries twice on a forced network failure, and gives up immediately on a 404.

Done when:

- The Network tab shows requests going to the host in `VITE_API_URL`.
- Changing the env and restarting the dev server changes that host.
- No feature file imports `axios` except `src/lib/api.ts`.
- A 404 on `/posts/999999` shows your message, not a raw Axios stack.

---

## 6. Authentication and security

The Posts desk uses a fake session so you can practice the shape of a real one. JSONPlaceholder has no accounts. The token is a string you invent.

### Where a token can live

| Storage | What it gives you | What it costs |
| --- | --- | --- |
| Memory (a module variable) | The token dies on refresh. Other scripts on the page can still read it if they run in the page. | The user logs in again after a reload, unless a refresh cookie restores the session. |
| `httpOnly` cookie | JavaScript cannot read it, so an XSS payload cannot copy it out. The browser attaches it to requests. | You need the API to set the cookie, and you need CSRF protection (`SameSite`, and a CSRF token if you accept cross-site form posts). |
| `localStorage` | Survives refresh and is easy to read from anywhere in the app. | Any XSS can read it. Leave access tokens out of `localStorage`. |

The production shape this track is aiming at: a short-lived access token in memory, and a refresh token in an `httpOnly` cookie that JavaScript never sees. P6 implements the memory half and the refresh *sequence*. It does not set a real cookie, because this API cannot.

### Token refresh flow

When a request returns 401:

1. If this request is the refresh call itself, the session is over. Clear the token and redirect to `/login`.
2. Otherwise, start one refresh. Other 401s that arrive while it is in flight wait on the same promise. That is the single-flight.
3. If the refresh returns a new access token, retry the waiting requests with that token.
4. If the refresh fails, clear the token and redirect to `/login`.

Use a separate Axios instance for the refresh call. If the refresh goes through the same interceptor, a 401 on refresh will try to refresh again.

```ts
let accessToken: string | null = null
let refreshPromise: Promise<string | null> | null = null

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = refreshSession().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}
```

`refreshSession` in this exercise is a local function. First call resolves `"demo-token-2"`. A later call resolves `null`, so you can test both branches. A real app would `POST /auth/refresh` with the cookie and no Authorization header.

In the response interceptor, mark the retried config (`retried: true` on the request config) so a second 401 logs the user out instead of looping.

### Route guards

P1 already redirects `/saved` when `getAccessToken()` is null. After P6, login sets the token and navigates to the `from` query param, falling back to `/posts`. Logout sets the token to `null` and navigates to `/login`.

The guard lives in the loader, so the protected page does not render for a signed-out user. A component that returns `<Navigate>` also works. The loader is earlier: the protected module's data does not start loading.

### Practice P6 — Auth

Files: `src/features/auth/token.ts`, `src/features/auth/LoginPage.tsx`, the interceptor in `src/lib/api.ts`.

Steps:

1. Login form: any non-empty name sets the access token to `"demo-token"` and navigates to `from` or `/posts`.
2. `/saved` stays behind `requireToken`. Show the person's name there, from Zustand or from router state. The name is client state. The token stays in the module variable, not in the Zustand persist config.
3. Add a button, "Simulate expired token", that makes the next API call take the 401 path.
4. That path calls `refreshAccessToken` once, even if two requests fail together, then retries.
5. A second simulate, whose refresh returns `null`, clears the token and lands on `/login`.

Done when:

- Logged out, `/saved` never paints the saved page.
- After login, refresh of the browser drops the token (it was only in memory) and `/saved` redirects again.
- The Network tab, or a `console.count` inside refresh, shows one refresh for two parallel 401s.
- You can explain, without notes, why this demo does not put the token in `localStorage`.

---

## 7. UI patterns and accessibility

This sitting is the surface of the Posts desk. The behavior from P1–P6 stays. You are making it usable with the keyboard, the screen reader, and a slow network.

Install when you start P7:

```bash
npm install @tanstack/react-table i18next react-i18next
```

Install the [axe DevTools](https://www.deque.com/axe/devtools/) browser extension. That is the checker the practice uses. You do not need an npm package for it.

### Modals, portals, and toasts

A modal rendered inside a transformed or overflow-hidden parent gets clipped. `createPortal(node, document.body)` renders it at the end of `document.body` while the component stays in the React tree, so props and state still work.

The dialog has `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing at its heading. On open, remember `document.activeElement`, then focus the Cancel button. On close, focus that element again. Escape closes. Tab from the last control moves to the first, and Shift+Tab from the first moves to the last, so focus cannot sit on the page behind the overlay.

```tsx
return createPortal(
  <div role="presentation" className="fixed inset-0 z-50 grid place-items-center bg-stone-900/40 p-4">
    <div role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <h2 id="confirm-title">Delete this post?</h2>
      <button type="button" onClick={onClose}>Cancel</button>
      <button type="button" onClick={onConfirm}>Delete</button>
    </div>
  </div>,
  document.body,
)
```

If `onClose` is a new function every render, an effect that depends on it will re-run and steal focus. Pass a stable callback.

A toast is a short confirmation, not a dialog. One region is enough:

```tsx
<div role="status" aria-live="polite">
  {message}
</div>
```

Hold the message in the Zustand store from P3. Set it when create succeeds. Clear it after a few seconds, and clear the timeout when a new toast replaces it. `role="status"` announces polite updates. A form error stays next to the field. It does not become a toast that disappears.

### Tables with TanStack Table

TanStack Table is a headless model. It gives you rows, sort state, filter state, and page state. You render the `<table>`.

```tsx
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table"

const columns: ColumnDef<Post>[] = [
  { accessorKey: "id", header: "ID" },
  { accessorKey: "title", header: "Title" },
  { accessorKey: "body", header: "Body" },
]

const table = useReactTable({
  data: posts.data?.items ?? [],
  columns,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
})
```

Sort headers are buttons. The button name includes the column and the current direction. Pagination buttons say "Previous page" and "Next page". If the server is already paging (P2), let the server own the page and use the table for sort and filter of the current page. Two paginations on the same rows will fight. Pick server paging for the posts list.

### Skeletons and empty states

These are different screens:

| Situation | What you render |
| --- | --- |
| `isPending` | Skeleton rows, `aria-busy="true"` on the region. The pulses are `aria-hidden`. |
| `isError` | The normalised message and a Retry button. |
| Success, zero posts | "No posts yet" and a link to `/posts/new`. |
| Success, filter matches nothing | "No posts match that filter" and a control that clears the filter. |

A spinner in all four cases hides which problem the person has.

### Focus, ARIA, and the keyboard

Carry the Part 1 rules forward, and add these:

- Every control has a visible `focus-visible` ring.
- Icon-only buttons have an accessible name (`aria-label`).
- The modal traps Tab and restores focus, as above.
- The toast region uses `aria-live`.
- Table sort controls are buttons, and the active sort is exposed with `aria-sort` on the `<th>` (`ascending`, `descending`, or `none`).

### axe DevTools

Open the posts page, run axe DevTools, and read the first serious issue. Fix it in the markup. Typical finds on a first table: a missing header cell name, a low-contrast grey, a button with no name. Scan again. The practice is the loop, not a score of zero on the whole internet.

### i18n with react-i18next

Initialize once, before the app renders. Import `src/lib/i18n.ts` from `main.tsx`.

```tsx
import i18n from "i18next"
import { initReactI18next } from "react-i18next"

void i18n.use(initReactI18next).init({
  lng: "en",
  fallbackLng: "en",
  resources: {
    en: {
      translation: {
        "posts.empty": "No posts yet",
        "posts.new": "New post",
      },
    },
    hi: {
      translation: {
        "posts.empty": "अभी कोई पोस्ट नहीं",
        "posts.new": "नई पोस्ट",
      },
    },
  },
})
```

```tsx
const { t, i18n } = useTranslation()

<button type="button" onClick={() => void i18n.changeLanguage("hi")}>
  {t("posts.new")}
</button>
```

Translate the strings you wrote, including the empty state and the nav. Leave the API's post titles in the language the API returned. A language toggle in the layout is the whole feature for this sitting.

### Practice P7 — UI

Bring the desk together on `/posts`.

Steps:

1. Render the current page in a TanStack Table with sortable headers and a title filter.
2. Show skeleton rows while the list query is pending. Show the empty copy when a filter matches nothing.
3. Delete (or "discard pin") opens a portal dialog. Escape closes it. Focus returns to the button that opened it.
4. A successful create sets a toast. The status region announces it.
5. Switch the UI strings between English and Hindi.
6. Run axe DevTools on `/posts` and on the open dialog. Fix every serious issue it reports on those two views.

Done when:

- You can sort, filter, open the dialog, and close it using only the keyboard.
- The skeleton and the empty filter state are both reachable, and they are not the same component with different text stuffed into a spinner.
- Changing language changes your strings and leaves the post titles alone.
- axe reports no serious issues on the list and the open dialog.

---

## Confirmed practice checklist

Do these in order. Tick a box in your head only when its "done when" section above is all true, and `npm run build` passes.

- **P1 Routing.** Nested layout with `<Outlet />`, `/posts` and `/posts/:postId`, a loader, a protected `/saved` redirect, a splat 404, a route `lazy` page, and one `React.lazy` + `Suspense` widget.
- **P2 Server state.** Query keys for the list page and the detail. `keepPreviousData` pagination. An infinite "load more" view. Create invalidates `["posts"]`. Pin updates the cache optimistically and rolls back. DevTools is open while you do this.
- **P3 Client state.** A persisted Zustand store for sidebar and density. Posts stay in Query. Five lines, in your own words, on Zustand vs Redux Toolkit vs TanStack Query.
- **P4 Forms.** React Hook Form + Zod on `/posts/new`. Field array of tags. Async reserved-title check. File size check. Submit calls the create mutation.
- **P5 API.** One Axios instance. `VITE_API_URL`. Auth header interceptor. Errors normalised to `{ status, message }`. Queries retry; the create mutation does not; a 404 does not retry.
- **P6 Auth.** Access token in memory. Login and logout. Loader guard. One shared refresh for parallel 401s. A failed refresh clears the token and returns to `/login`.
- **P7 UI.** Portal confirm dialog with focus restore. Live toast. TanStack Table sort and filter. Skeleton and empty states. English and Hindi strings. axe DevTools clean on the list and the dialog.

When P7 is done, you have practiced every topic in this block on one app. The Notes app from Part 1 can grow the same way later: routes for a note, a query if a real API appears, Hook Form for the editor, and the same dialog and toast.
