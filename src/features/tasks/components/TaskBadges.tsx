import { cn } from '../../../utils/cn'
import { PRIORITY_LABELS, STATUS_LABELS } from '../constants'
import type { TaskPriority, TaskStatus } from '../types'

const statusStyles: Record<TaskStatus, string> = {
  todo: 'bg-slate-100 text-slate-700',
  in_progress: 'bg-amber-100 text-amber-800',
  done: 'bg-emerald-100 text-emerald-800',
}

const priorityStyles: Record<TaskPriority, string> = {
  low: 'text-slate-600',
  medium: 'text-indigo-700',
  high: 'font-semibold text-red-700',
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
        statusStyles[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}

export function PriorityLabel({ priority }: { priority: TaskPriority }) {
  return (
    <span className={cn('text-sm', priorityStyles[priority])}>{PRIORITY_LABELS[priority]}</span>
  )
}
