import { Button, Skeleton } from '../../../components/ui'
import { formatDate } from '../../../utils/format'
import type { Task } from '../types'
import { PriorityLabel, StatusBadge } from './TaskBadges'

const headerCell =
  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'
const cell = 'px-4 py-3 text-sm text-slate-700'
// Lower-priority columns are hidden on small screens.
const desktopOnly = 'hidden md:table-cell'

function TableHead() {
  return (
    <thead className="bg-slate-50">
      <tr>
        <th scope="col" className={headerCell}>
          Title
        </th>
        <th scope="col" className={headerCell}>
          Status
        </th>
        <th scope="col" className={`${headerCell} ${desktopOnly}`}>
          Priority
        </th>
        <th scope="col" className={`${headerCell} ${desktopOnly}`}>
          Assignee
        </th>
        <th scope="col" className={`${headerCell} ${desktopOnly}`}>
          Due
        </th>
        <th scope="col" className={headerCell}>
          <span className="sr-only">Actions</span>
        </th>
      </tr>
    </thead>
  )
}

interface TaskTableProps {
  tasks: Task[]
  onDelete: (task: Task) => void
}

export function TaskTable({ tasks, onDelete }: TaskTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200">
        <caption className="sr-only">Tasks</caption>
        <TableHead />
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr key={task.id} className="hover:bg-slate-50">
              <td className={`${cell} font-medium text-slate-900`}>{task.title}</td>
              <td className={cell}>
                <StatusBadge status={task.status} />
              </td>
              <td className={`${cell} ${desktopOnly}`}>
                <PriorityLabel priority={task.priority} />
              </td>
              <td className={`${cell} ${desktopOnly}`}>{task.assignee}</td>
              <td className={`${cell} ${desktopOnly} whitespace-nowrap`}>
                {formatDate(task.dueDate)}
              </td>
              <td className={`${cell} text-right`}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete task: ${task.title}`}
                  onClick={() => onDelete(task)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Same layout as the real table, so nothing jumps when data arrives. */
export function TaskTableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white" aria-busy="true">
      <span role="status" className="sr-only">
        Loading tasks
      </span>
      <table className="min-w-full divide-y divide-slate-200" aria-hidden="true">
        <TableHead />
        <tbody className="divide-y divide-slate-100">
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              <td className={cell}>
                <Skeleton className="h-4 w-48" />
              </td>
              <td className={cell}>
                <Skeleton className="h-5 w-20 rounded-full" />
              </td>
              <td className={`${cell} ${desktopOnly}`}>
                <Skeleton className="h-4 w-14" />
              </td>
              <td className={`${cell} ${desktopOnly}`}>
                <Skeleton className="h-4 w-16" />
              </td>
              <td className={`${cell} ${desktopOnly}`}>
                <Skeleton className="h-4 w-24" />
              </td>
              <td className={cell}>
                <Skeleton className="ml-auto h-4 w-12" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
