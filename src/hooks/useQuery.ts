import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, isAbortError, toApiError } from '../lib/api/ApiError'

export type QueryStatus = 'loading' | 'error' | 'success'

interface SettledResult<T> {
  /** Which request (key + refetch count) produced this result. */
  requestId: string
  data: T | undefined
  error: ApiError | null
}

/**
 * Minimal server-state hook: fetches when `key` changes, cancels stale
 * requests, keeps the previous data on screen while the next page loads, and
 * exposes `refetch`. Swap for TanStack Query when caching across screens is
 * needed; the call sites would barely change.
 */
export function useQuery<T>(key: string, fetcher: (signal: AbortSignal) => Promise<T>) {
  const [refetchCount, setRefetchCount] = useState(0)
  const [settled, setSettled] = useState<SettledResult<T>>({
    requestId: '',
    data: undefined,
    error: null,
  })

  // Latest fetcher without making it an effect dependency.
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    const requestId = `${key}#${refetchCount}`
    const controller = new AbortController()

    fetcherRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ requestId, data, error: null })
      },
      (error: unknown) => {
        if (controller.signal.aborted || isAbortError(error)) return
        setSettled((prev) => ({ requestId, data: prev.data, error: toApiError(error) }))
      },
    )

    return () => controller.abort()
  }, [key, refetchCount])

  const refetch = useCallback(() => setRefetchCount((n) => n + 1), [])

  // Everything below is derived during render, not stored.
  const isFetching = settled.requestId !== `${key}#${refetchCount}`
  const { data, error } = settled
  let status: QueryStatus
  if (data === undefined) status = isFetching ? 'loading' : error ? 'error' : 'success'
  else status = !isFetching && error ? 'error' : 'success'

  return { data, error: isFetching ? null : error, status, isFetching, refetch }
}
