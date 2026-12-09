import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { PAGE_SIZE, STATUS_LABELS } from '../constants'
import type { TaskListParams, TaskStatus } from '../types'

function parseStatus(value: string | null): TaskStatus | '' {
  return value && value in STATUS_LABELS ? (value as TaskStatus) : ''
}

/**
 * Filters live in the URL, not in global state: they survive a refresh,
 * can be shared as a link, and work with the back button.
 */
export function useTaskFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters: TaskListParams = {
    search: searchParams.get('q') ?? '',
    status: parseStatus(searchParams.get('status')),
    page: Math.max(1, Number(searchParams.get('page')) || 1),
    pageSize: PAGE_SIZE,
  }

  const update = useCallback(
    (changes: Record<string, string | number>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || (key === 'page' && value === 1)) next.delete(key)
            else next.set(key, String(value))
          }
          // Any filter change starts again from page 1.
          if (!('page' in changes)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const setSearch = useCallback((search: string) => update({ q: search }), [update])
  const setStatus = useCallback((status: TaskStatus | '') => update({ status }), [update])
  const setPage = useCallback((page: number) => update({ page }), [update])
  const clearFilters = useCallback(() => update({ q: '', status: '' }), [update])

  const hasActiveFilters = filters.search !== '' || filters.status !== ''

  return { filters, hasActiveFilters, setSearch, setStatus, setPage, clearFilters }
}
