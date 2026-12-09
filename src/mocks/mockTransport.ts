/**
 * A tiny in-browser backend. It has the same signature as `fetch`, so the
 * HTTP client does not know whether it is talking to this or a real server.
 * Plays the role MSW would in a larger project.
 *
 * Demo hooks:
 *  - a task title containing "fail" returns a 500 on create
 *  - search for "error" returns a 500 on the list
 */
import { env } from '../config/env'
import type { CreateTaskRequest, Task } from '../features/tasks/types'
import { tasks, users } from './db'

const LATENCY_MS = 500

interface MockResult {
  status: number
  body?: unknown
}

function json(status: number, body?: unknown): MockResult {
  return { status, body }
}

function wait(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function userIdFromHeaders(headers: HeadersInit | undefined): string | null {
  const auth = new Headers(headers).get('Authorization') ?? ''
  const match = /^Bearer mock-token-(\w+)$/.exec(auth)
  return match && users.some((u) => u.id === match[1]) ? match[1] : null
}

function handle(
  method: string,
  path: string,
  query: URLSearchParams,
  body: unknown,
  userId: string | null,
): MockResult {
  if (method === 'POST' && path === '/auth/login') {
    const { email, password } = (body ?? {}) as { email?: string; password?: string }
    const user = users.find(
      (u) => u.email === email?.trim().toLowerCase() && u.password === password,
    )
    if (!user) return json(401, { message: 'Invalid email or password.' })
    const { password: _omit, ...publicUser } = user
    return json(200, { token: `mock-token-${user.id}`, user: publicUser })
  }

  // Everything below requires a valid token.
  if (!userId) return json(401, { message: 'Not authenticated.' })

  if (method === 'GET' && path === '/auth/me') {
    const { password: _omit, ...publicUser } = users.find((u) => u.id === userId)!
    return json(200, publicUser)
  }

  if (method === 'GET' && path === '/tasks') {
    const search = (query.get('search') ?? '').toLowerCase()
    if (search === 'error') return json(500, { message: 'Simulated server error.' })
    const status = query.get('status')
    const page = Math.max(1, Number(query.get('page')) || 1)
    const pageSize = Math.max(1, Number(query.get('pageSize')) || 10)
    const filtered = tasks
      .filter((t) => !status || t.status === status)
      .filter(
        (t) =>
          !search ||
          t.title.toLowerCase().includes(search) ||
          t.assignee.toLowerCase().includes(search),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const start = (page - 1) * pageSize
    return json(200, {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    })
  }

  if (method === 'POST' && path === '/tasks') {
    const input = body as CreateTaskRequest
    if (!input?.title || input.title.trim().length < 3) {
      return json(422, {
        message: 'Please fix the highlighted fields.',
        fieldErrors: { title: 'Title is too short.' },
      })
    }
    if (input.title.toLowerCase().includes('fail'))
      return json(500, { message: 'Simulated server error.' })
    const task: Task = {
      ...input,
      title: input.title.trim(),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }
    tasks.unshift(task)
    return json(201, task)
  }

  const deleteMatch = /^\/tasks\/([\w-]+)$/.exec(path)
  if (method === 'DELETE' && deleteMatch) {
    const index = tasks.findIndex((t) => t.id === deleteMatch[1])
    if (index === -1) return json(404, { message: 'Task not found.' })
    tasks.splice(index, 1)
    return json(204)
  }

  return json(404, { message: `No mock handler for ${method} ${path}` })
}

export async function mockTransport(input: string, init: RequestInit = {}): Promise<Response> {
  await wait(LATENCY_MS, init.signal)

  const url = new URL(input, window.location.origin)
  const basePath = new URL(env.apiUrl, window.location.origin).pathname.replace(/\/$/, '')
  const path = url.pathname.slice(basePath.length) || '/'
  const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined
  const result = handle(
    init.method ?? 'GET',
    path,
    url.searchParams,
    body,
    userIdFromHeaders(init.headers),
  )

  return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
    status: result.status,
    headers: { 'Content-Type': 'application/json' },
  })
}
