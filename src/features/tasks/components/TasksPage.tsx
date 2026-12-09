import { useState } from 'react'
import { Button, EmptyState, ErrorState, Modal, Pagination } from '../../../components/ui'
import { useMutation } from '../../../hooks/useMutation'
import { tasksApi } from '../api/tasksApi'
import { useTaskFilters } from '../hooks/useTaskFilters'
import { useTasks } from '../hooks/useTasks'
import type { Task } from '../types'
import { CreateTaskForm } from './CreateTaskForm'
import { TaskFilters } from './TaskFilters'
import { TaskTable, TaskTableSkeleton } from './TaskTable'

/**
 * Container component: wires hooks (data + URL state) to presentational
 * components. It owns only UI state: which dialog is open and the last notice.
 */
export function TasksPage() {
  const { filters, hasActiveFilters, setSearch, setStatus, setPage, clearFilters } =
    useTaskFilters()
  const tasksQuery = useTasks(filters)
  const deleteTask = useMutation(tasksApi.remove)

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [notice, setNotice] = useState('')

  const data = tasksQuery.data
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  function handleCreated(task: Task) {
    setIsCreateOpen(false)
    setNotice(`Task "${task.title}" created.`)
    // New tasks appear first: go to page 1 without the filters that might hide it.
    if (filters.page === 1 && !hasActiveFilters) tasksQuery.refetch()
    else clearFilters()
  }

  async function confirmDelete() {
    if (!taskToDelete) return
    try {
      await deleteTask.mutate(taskToDelete.id)
      setNotice(`Task "${taskToDelete.title}" deleted.`)
      setTaskToDelete(null)
      // Deleting the last row of a page: step back one page.
      if (data && data.items.length === 1 && filters.page > 1) setPage(filters.page - 1)
      else tasksQuery.refetch()
    } catch {
      // deleteTask.error is shown inside the dialog.
    }
  }

  function renderContent() {
    if (tasksQuery.status === 'loading') return <TaskTableSkeleton rows={filters.pageSize} />

    if (tasksQuery.status === 'error' && !data) {
      return (
        <ErrorState
          message={tasksQuery.error?.message ?? 'Could not load tasks.'}
          onRetry={tasksQuery.refetch}
        />
      )
    }

    if (!data || data.items.length === 0) {
      return hasActiveFilters ? (
        <EmptyState
          title="No tasks match your filters"
          description="Try a different search term or status."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No tasks yet"
          description="Create your first task to get started."
          action={<Button onClick={() => setIsCreateOpen(true)}>New task</Button>}
        />
      )
    }

    return (
      <div className="flex flex-col gap-4">
        {tasksQuery.status === 'error' && (
          <ErrorState
            title="Could not refresh"
            message={tasksQuery.error?.message ?? ''}
            onRetry={tasksQuery.refetch}
          />
        )}
        <div className={tasksQuery.isFetching ? 'opacity-60 transition-opacity' : undefined}>
          <TaskTable tasks={data.items} onDelete={setTaskToDelete} />
        </div>
        <Pagination page={filters.page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    )
  }

  return (
    <section aria-labelledby="tasks-heading" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 id="tasks-heading" className="text-2xl font-semibold text-slate-900">
            Tasks
          </h1>
          {data && (
            <p className="text-sm text-slate-500">
              {data.total} {data.total === 1 ? 'task' : 'tasks'}
            </p>
          )}
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>New task</Button>
      </div>

      {/* Screen readers hear create/delete results without focus moving. */}
      <p
        role="status"
        aria-live="polite"
        className={
          notice ? 'rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800' : 'sr-only'
        }
      >
        {notice}
      </p>

      <TaskFilters
        search={filters.search}
        status={filters.status}
        hasActiveFilters={hasActiveFilters}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onClear={clearFilters}
      />

      {renderContent()}

      <Modal open={isCreateOpen} title="New task" onClose={() => setIsCreateOpen(false)}>
        <CreateTaskForm onCreated={handleCreated} onCancel={() => setIsCreateOpen(false)} />
      </Modal>

      <Modal
        open={taskToDelete !== null}
        title="Delete task?"
        onClose={() => {
          setTaskToDelete(null)
          deleteTask.reset()
        }}
      >
        <p className="text-sm text-slate-600">
          “{taskToDelete?.title}” will be permanently deleted. This cannot be undone.
        </p>
        {deleteTask.error && (
          <p role="alert" className="text-sm text-red-700">
            {deleteTask.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setTaskToDelete(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={deleteTask.isPending} onClick={confirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </section>
  )
}
