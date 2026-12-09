export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string
  /** ISO date, YYYY-MM-DD */
  dueDate: string
  /** ISO timestamp */
  createdAt: string
}

/** Query sent to GET /tasks */
export interface TaskListParams {
  search: string
  status: TaskStatus | ''
  page: number
  pageSize: number
}

/** Body sent to POST /tasks */
export interface CreateTaskRequest {
  title: string
  status: TaskStatus
  priority: TaskPriority
  assignee: string
  dueDate: string
}
