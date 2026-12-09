import { Navigate, Outlet, useLocation } from 'react-router'
import { Spinner } from '../../../components/ui'
import { useAuth } from '../useAuth'

/** Renders child routes only for signed-in users; otherwise sends them to /login. */
export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center text-indigo-600">
        <Spinner label="Checking your session" />
      </div>
    )
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return <Outlet />
}
