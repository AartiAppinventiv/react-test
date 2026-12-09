const plan = [
  {
    day: 'Mon',
    focus: 'Counter, then a todo list',
    topics: 'Props, state, lists, and keys',
  },
  {
    day: 'Tue',
    focus: 'Controlled form',
    topics: 'Validation messages next to each field',
  },
  {
    day: 'Wed',
    focus: 'Fetch on mount',
    topics: 'Loading, error, and AbortController cleanup',
  },
  {
    day: 'Thu',
    focus: 'Split a large component',
    topics: 'Smaller components and two custom hooks',
  },
  {
    day: 'Fri',
    focus: 'Theme switcher and cart',
    topics: 'Context and useReducer',
  },
] as const

const partTwo = [
  {
    id: 'P1',
    focus: 'Routing',
    topics: 'Nested layout, params, loaders, 404, lazy',
  },
  {
    id: 'P2',
    focus: 'Server state',
    topics: 'TanStack Query, cache, pagination',
  },
  {
    id: 'P3',
    focus: 'Client state',
    topics: 'Zustand, and when Redux Toolkit fits',
  },
  {
    id: 'P4',
    focus: 'Forms',
    topics: 'React Hook Form, Zod, field arrays, files',
  },
  {
    id: 'P5',
    focus: 'API client',
    topics: 'Axios, interceptors, env base URL',
  },
  {
    id: 'P6',
    focus: 'Auth',
    topics: 'Memory token, refresh, protected pages',
  },
  {
    id: 'P7',
    focus: 'UI patterns',
    topics: 'Modal, toast, table, skeleton, axe, i18n',
  },
] as const

function App() {
  return (
    <main className="min-h-svh bg-stone-50 text-stone-900">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-sm font-medium tracking-wide text-stone-500">Study repo</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          React, from the mental model up
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-stone-600">
          Vite, React 19, TypeScript, and Tailwind are ready. Read{' '}
          <code className="rounded bg-stone-200 px-1.5 py-0.5 text-base text-stone-800">
            README.md
          </code>{' '}
          in order. Part 1 is the Notes app. Part 2 is the Posts desk, one practice task at a time.
        </p>

        <h2 className="mt-10 text-lg font-semibold tracking-tight">Part 1 practice</h2>
        <ol className="mt-4 space-y-3">
          {plan.map((item) => (
            <li
              key={item.day}
              className="grid gap-1 rounded-xl border border-stone-200 bg-white px-4 py-3 sm:grid-cols-[4rem_1fr] sm:items-baseline sm:gap-4"
            >
              <span className="text-sm font-semibold text-stone-500">{item.day}</span>
              <span>
                <span className="font-medium">{item.focus}</span>
                <span className="mt-0.5 block text-sm text-stone-500">{item.topics}</span>
              </span>
            </li>
          ))}
        </ol>

        <section className="mt-10 rounded-xl bg-stone-900 px-5 py-4 text-stone-100">
          <h2 className="text-base font-semibold">Assignment: Notes app</h2>
          <p className="mt-1 text-sm leading-relaxed text-stone-300">
            Create, edit, delete, and search notes with tags. Persist them with a localStorage hook,
            keep the UI keyboard accessible, style it with Tailwind, and stay in TypeScript. Finish
            with a Profiler screenshot that shows typing does not re-render the whole list.
          </p>
        </section>

        <h2 className="mt-12 text-lg font-semibold tracking-tight">Part 2 practice</h2>
        <p className="mt-2 text-sm text-stone-500">
          Confirmed tasks. Finish a row before you start the next one. The steps and “done when”
          checks are in the README.
        </p>
        <ol className="mt-4 space-y-3">
          {partTwo.map((item) => (
            <li
              key={item.id}
              className="grid gap-1 rounded-xl border border-stone-200 bg-white px-4 py-3 sm:grid-cols-[4rem_1fr] sm:items-baseline sm:gap-4"
            >
              <span className="text-sm font-semibold text-stone-500">{item.id}</span>
              <span>
                <span className="font-medium">{item.focus}</span>
                <span className="mt-0.5 block text-sm text-stone-500">{item.topics}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-sm text-stone-500">
          This screen is a placeholder. Replace it as the exercises land in{' '}
          <code className="text-stone-700">src/</code>. Docs live at{' '}
          <a
            className="font-medium text-stone-800 underline decoration-stone-300 underline-offset-4 hover:decoration-stone-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-800"
            href="https://react.dev/learn"
          >
            react.dev/learn
          </a>
          .
        </p>
      </div>
    </main>
  )
}

export default App
