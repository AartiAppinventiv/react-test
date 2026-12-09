import type { User } from '../features/auth/types'
import type { Task, TaskPriority, TaskStatus } from '../features/tasks/types'

/** In-memory data. Resets on page reload. */
export const users: Array<User & { password: string }> = [
  { id: 'u1', name: 'Demo User', email: 'demo@example.com', password: 'password123' },
]

const titles = [
  'Set up CI pipeline',
  'Design login screen',
  'Write API contract for tasks',
  'Fix pagination bug',
  'Add empty state illustrations',
  'Review accessibility report',
  'Update dependencies',
  'Plan sprint demo',
  'Refactor table component',
  'Add form validation messages',
  'Document folder structure',
  'Investigate slow dashboard',
]
const assignees = ['Asha', 'Ben', 'Chen', 'Dana']
const statuses: TaskStatus[] = ['todo', 'in_progress', 'done']
const priorities: TaskPriority[] = ['low', 'medium', 'high']

function daysFromNow(days: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}

export const tasks: Task[] = Array.from({ length: 30 }, (_, i) => ({
  id: `t${i + 1}`,
  title: `${titles[i % titles.length]}${i >= titles.length ? ` #${i + 1}` : ''}`,
  status: statuses[i % statuses.length],
  priority: priorities[(i * 2) % priorities.length],
  assignee: assignees[i % assignees.length],
  dueDate: daysFromNow((i % 14) - 3)
    .toISOString()
    .slice(0, 10),
  createdAt: daysFromNow(-i).toISOString(),
}))
