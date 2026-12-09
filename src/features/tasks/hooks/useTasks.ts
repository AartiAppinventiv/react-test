import { useQuery } from '../../../hooks/useQuery'
import { tasksApi } from '../api/tasksApi'
import type { TaskListParams } from '../types'

/** Server state for the task list. The key changes whenever a filter does. */
export function useTasks(params: TaskListParams) {
  const key = `tasks:${JSON.stringify(params)}`
  return useQuery(key, (signal) => tasksApi.list(params, signal))
}
