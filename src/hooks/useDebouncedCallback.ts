import { useCallback, useEffect, useRef } from 'react'

/** Returns a function that calls `fn` only after `delay` ms without another call. */
export function useDebouncedCallback<A extends unknown[]>(fn: (...args: A) => void, delay: number) {
  const fnRef = useRef(fn)
  const timerRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    fnRef.current = fn
  })

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  return useCallback(
    (...args: A) => {
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => fnRef.current(...args), delay)
    },
    [delay],
  )
}
