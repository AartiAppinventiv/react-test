import { useState } from 'react'
import { Button, SelectField, TextField } from '../../../components/ui'
import { useForm } from '../../../hooks/useForm'
import { useMutation } from '../../../hooks/useMutation'
import { toApiError } from '../../../lib/api/ApiError'
import { todayIso } from '../../../utils/format'
import { tasksApi } from '../api/tasksApi'
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../constants'
import type { CreateTaskRequest, Task } from '../types'
import { validateTask } from '../utils/validateTask'

interface CreateTaskFormProps {
  onCreated: (task: Task) => void
  onCancel: () => void
}

const initialValues: CreateTaskRequest = {
  title: '',
  assignee: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
}

export function CreateTaskForm({ onCreated, onCancel }: CreateTaskFormProps) {
  const form = useForm(initialValues, validateTask)
  const createTask = useMutation(tasksApi.create)
  const [formError, setFormError] = useState<string | null>(null)

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      const task = await createTask.mutate({ ...values, title: values.title.trim() })
      onCreated(task)
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.fieldErrors) form.setErrors(apiError.fieldErrors)
      setFormError(apiError.message)
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}
      <TextField label="Title" autoFocus maxLength={120} {...form.field('title')} />
      <TextField label="Assignee" {...form.field('assignee')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Status" options={STATUS_OPTIONS} {...form.field('status')} />
        <SelectField label="Priority" options={PRIORITY_OPTIONS} {...form.field('priority')} />
      </div>
      <TextField label="Due date" type="date" min={todayIso()} {...form.field('dueDate')} />
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={form.isSubmitting}>
          Create task
        </Button>
      </div>
    </form>
  )
}
