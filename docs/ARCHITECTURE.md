# Task Desk: architecture notes

A small task manager built to show the basics of a scalable React front end: sign in, see a paginated, searchable, filterable task table, create a task with validation, and delete a task with confirmation.

**Stack:** React 19, TypeScript, Vite, Tailwind 4, React Router. Linting uses oxlint, which implements the ESLint rule set (including `rules-of-hooks`). Formatting uses Prettier.

## Run it

```bash
cp .env.example .env    # optional: the defaults already use the mock backend
npm install
npm run dev
```

Sign in with `demo@example.com` / `password123`.

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check, then production build |
| `npm run lint` | oxlint |
| `npm run format` / `format:check` | Prettier |

## Folder structure

```text
src/
  main.tsx                 entry point
  app/                     composition: providers, router, layout, 404
  config/env.ts            all environment variables, read in one place
  lib/api/                 HTTP layer, independent of any feature
    httpClient.ts          the single fetch wrapper (base URL, token, errors)
    ApiError.ts            error normalisation
    tokenStorage.ts        where the access token lives
    types.ts               shared API contracts (Paginated<T>, error body)
  mocks/                   in-browser mock backend (stands in for MSW)
  components/ui/           reusable presentational components, no business logic
  hooks/                   reusable hooks: useQuery, useMutation, useForm, useDebouncedCallback
  utils/                   pure helpers: cn, formatDate
  features/
    auth/                  types, api, context and provider, login page, route guard
    tasks/
      types.ts             domain types and request/response contracts
      constants.ts         labels, options, page size
      api/tasksApi.ts      data access: the only file that knows task endpoints
      hooks/               useTasks (server state), useTaskFilters (URL state)
      utils/               validateTask
      components/          TasksPage (container) + presentational pieces
  legacy/                  the original study-plan welcome screen, not mounted
```

**Rule:** code stays inside its feature until a second feature needs it, and only then moves to `components/`, `hooks/` or `utils/`.

### Layers and responsibilities

```text
UI component  →  feature hook  →  feature api  →  httpClient  →  transport (fetch | mock)
TaskTable        useTasks          tasksApi        http.get       mockTransport
```

- **Presentational components** (`components/ui`, `TaskTable`, `TaskFilters`) get data through props and report user actions through callbacks. They never fetch.
- **Container component** (`TasksPage`) connects hooks to presentational components and owns UI-only state (which dialog is open, the last notice).
- **Hooks** own data fetching and state logic.
- **Feature API modules** map one function to one endpoint and know nothing about React.
- **`httpClient`** knows nothing about features.

## How the assignment is covered

### 1. Architecture
- Folders are organised by feature (`features/auth`, `features/tasks`), with shared layers kept separate.
- UI, business logic (hooks, validation), services (`*Api.ts`) and data access (`httpClient`) are separate files with one direction of dependency.
- The shared UI kit is in `components/ui`: Button, TextField, SelectField, Modal, Pagination, Skeleton, Spinner, EmptyState, ErrorState.

### 2. State management and data flow
| Kind of state | Where it lives | Why |
| --- | --- | --- |
| Server state (tasks, current user) | `useQuery` / `useMutation` hooks | Data that belongs to the server: loading, error, refetch, cancellation |
| Session (who is signed in) | `AuthProvider` context | The only state almost every screen needs |
| Filters, search, page | The URL (`useTaskFilters`) | Survives a refresh, can be shared as a link, works with Back |
| UI state (dialogs, input text) | Local `useState` | Nobody else needs it |

There is no global store, because nothing needs one yet. Data flows down through props and events flow up through callbacks, so nothing is passed down more than one level.

Every data view handles four states. **Loading** shows a skeleton table with the same layout. **Error** shows an `ErrorState` with a retry button. **Empty** shows different copy for "no tasks" and "no tasks match your filters". **Success** shows the table. When the page or filters change, the previous data stays on screen, dimmed, until the new data arrives.

### 3. API integration readiness
- There is one client, `lib/api/httpClient.ts`. Features call `http.get/post/put/delete` through their `*Api.ts` modules.
- Request and response contracts are TypeScript interfaces: `CreateTaskRequest`, `TaskListParams`, `Paginated<Task>`, `LoginResponse` and `ErrorResponseBody`.
- The API URL and mock switch come from the environment: `VITE_API_URL` and `VITE_USE_MOCKS` (see `.env.example`).
- Every failure (network, HTTP status, aborted request) becomes an `ApiError { status, message, fieldErrors? }`. Server field errors (422) show up next to the matching form fields.
- Authentication: the token is attached as `Authorization: Bearer …`. A 401 signs the user out through a handler that `AuthProvider` registers. `ProtectedRoute` guards every route except `/login`, and after sign-in the user returns to the page they first asked for.
- Mocks: `mocks/mockTransport.ts` has the same signature as `fetch`, so the client cannot tell the difference. It adds 500 ms of latency and supports abort. It is loaded lazily, so it is a separate chunk.
- **Moving to a real backend:** set `VITE_USE_MOCKS=false` and `VITE_API_URL=https://…`. No component changes. If the real API's shapes differ, only the `*Api.ts` files and `types.ts` change.

Demo triggers in the mock backend: searching for `error` returns a 500 on the list, and a task title containing `fail` returns a 500 on create.

### 4. UI/UX and accessibility
- Layout: the header and content are capped at `max-w-6xl`. Filters stack on mobile. Low-priority table columns are hidden below `md`, and the table scrolls sideways if it still doesn't fit.
- Forms: one `useForm` hook serves both the login and task forms. Errors are validated on submit, then again on every change, and focus moves to the first invalid field.
- Table, search (debounced by 300 ms), status filter, pagination, create, and delete with confirmation.
- Accessibility:
  - Every input has a label.
  - Invalid fields set `aria-invalid`, and `aria-describedby` points to the error text.
  - Dialogs use the native `<dialog>`, which traps focus, closes on Escape and returns focus to the button that opened it.
  - Result messages use a `role="status"` live region.
  - Errors use `role="alert"`.
  - There is a skip link.
  - Delete buttons have labels such as "Delete task: X".
  - Focus rings are visible.

### 5. Code quality
- TypeScript is used throughout, with `noUnusedLocals` turned on.
- oxlint and Prettier both pass with no issues.
- Naming: components are `PascalCase.tsx`, hooks are `useX.ts`, and API modules are `xApi.ts`.
- There are no abstractions without a second use. `useForm` exists because two forms share it, and `useQuery` exists because every list will need it.

## Decisions and assumptions

1. **A small custom `useQuery` instead of TanStack Query.** The assignment asks for basic React understanding, and the hook shows what a server-state library does under the hood. Its API (`data`, `status`, `error`, `isFetching`, `refetch`) mirrors TanStack Query, so swapping it later only changes `useTasks`.
2. **A mock transport instead of MSW.** It needs no service worker setup and plays the same role. MSW could replace `mockTransport` without touching `httpClient` callers.
3. **The token is kept in `sessionStorage`** so the session survives a refresh during the demo. With a real backend, prefer an httpOnly refresh cookie plus an in-memory access token.
4. **Mock data lives in memory** and resets when the page reloads.
5. **There is no token refresh flow**, because the mock tokens don't expire. The 401 handler in `httpClient` is where that flow would go.
