import { http } from '../../../lib/api/httpClient'
import type { Paginated } from '../../../lib/api/types'
import type { CreateTaskRequest, Task, TaskListParams } from '../types'

export const tasksApi = {
  list: (params: TaskListParams, signal?: AbortSignal) =>
    http.get<Paginated<Task>>('/tasks', { query: { ...params }, signal }),
  create: (body: CreateTaskRequest) => http.post<Task>('/tasks', body),
  remove: (id: string) => http.delete(`/tasks/${id}`),
}
