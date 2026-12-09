import { useCallback, useState } from 'react'
import { ApiError, toApiError } from '../lib/api/ApiError'

type MutationStatus = 'idle' | 'pending' | 'error' | 'success'

/** Tracks the status of a write (create, update, delete). `fn` should be stable. */
export function useMutation<TVariables, TResult>(fn: (variables: TVariables) => Promise<TResult>) {
  const [status, setStatus] = useState<MutationStatus>('idle')
  const [error, setError] = useState<ApiError | null>(null)

  const mutate = useCallback(
    async (variables: TVariables): Promise<TResult> => {
      setStatus('pending')
      setError(null)
      try {
        const result = await fn(variables)
        setStatus('success')
        return result
      } catch (err) {
        const apiError = toApiError(err)
        setError(apiError)
        setStatus('error')
        throw apiError
      }
    },
    [fn],
  )

  const reset = useCallback(() => {
    setStatus('idle')
    setError(null)
  }, [])

  return { mutate, status, error, isPending: status === 'pending', reset }
}
