import type { FieldErrors } from '../../../hooks/useForm'
import { todayIso } from '../../../utils/format'
import type { CreateTaskRequest } from '../types'

export function validateTask(values: CreateTaskRequest): FieldErrors<CreateTaskRequest> {
  const errors: FieldErrors<CreateTaskRequest> = {}
  const title = values.title.trim()

  if (!title) errors.title = 'Title is required.'
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters.'
  else if (title.length > 80) errors.title = 'Title must be 80 characters or fewer.'

  if (!values.assignee.trim()) errors.assignee = 'Assignee is required.'

  if (!values.dueDate) errors.dueDate = 'Due date is required.'
  else if (values.dueDate < todayIso()) errors.dueDate = 'Due date cannot be in the past.'

  return errors
}
