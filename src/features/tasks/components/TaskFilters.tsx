import { useState } from 'react'
import { Button, SelectField, TextField } from '../../../components/ui'
import { useDebouncedCallback } from '../../../hooks/useDebouncedCallback'
import { STATUS_OPTIONS } from '../constants'
import type { TaskStatus } from '../types'

interface TaskFiltersProps {
  search: string
  status: TaskStatus | ''
  hasActiveFilters: boolean
  onSearchChange: (search: string) => void
  onStatusChange: (status: TaskStatus | '') => void
  onClear: () => void
}

const statusFilterOptions = [{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS]

export function TaskFilters({
  search,
  status,
  hasActiveFilters,
  onSearchChange,
  onStatusChange,
  onClear,
}: TaskFiltersProps) {
  // The input updates instantly; the URL (and the request) only after typing pauses.
  const [text, setText] = useState(search)
  const [syncedSearch, setSyncedSearch] = useState(search)
  if (search !== syncedSearch) {
    // The search was changed from outside (e.g. "Clear filters").
    setSyncedSearch(search)
    setText(search)
  }
  const debouncedSearch = useDebouncedCallback(onSearchChange, 300)

  return (
    <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <TextField
        label="Search tasks"
        type="search"
        placeholder="Search by title or assignee"
        className="sm:flex-1"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          debouncedSearch(event.target.value.trim())
        }}
      />
      <SelectField
        label="Status"
        className="sm:w-48"
        options={statusFilterOptions}
        value={status}
        onChange={(event) => onStatusChange(event.target.value as TaskStatus | '')}
      />
      {hasActiveFilters && (
        <Button variant="ghost" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  )
}
