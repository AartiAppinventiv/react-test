import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setUnauthorizedHandler } from '../../lib/api/httpClient'
import { tokenStorage } from '../../lib/api/tokenStorage'
import { authApi } from './api/authApi'
import { AuthContext, type AuthContextValue } from './AuthContext'
import type { AuthStatus, LoginRequest, User } from './types'

/**
 * The one piece of truly global client state: who is signed in.
 * Everything else lives in the feature that needs it.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStorage.get() ? 'checking' : 'anonymous',
  )

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setStatus('anonymous')
  }, [])

  // Any 401 from the API signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  // A token survived a refresh: confirm it with the server before trusting it.
  useEffect(() => {
    if (!tokenStorage.get()) return
    const controller = new AbortController()
    authApi.me(controller.signal).then(
      (me) => {
        setUser(me)
        setStatus('authenticated')
      },
      () => {
        if (!controller.signal.aborted) logout()
      },
    )
    return () => controller.abort()
  }, [logout])

  const login = useCallback(async (credentials: LoginRequest) => {
    const { token, user: signedIn } = await authApi.login(credentials)
    tokenStorage.set(token)
    setUser(signedIn)
    setStatus('authenticated')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout }),
    [user, status, login, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
