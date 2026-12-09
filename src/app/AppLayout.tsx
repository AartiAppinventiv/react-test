import { NavLink, Outlet } from 'react-router'
import { Button } from '../components/ui'
import { useAuth } from '../features/auth/useAuth'
import { cn } from '../utils/cn'

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <span className="font-semibold text-indigo-700">Task Desk</span>
            <nav aria-label="Main">
              <NavLink
                to="/tasks"
                className={({ isActive }) =>
                  cn(
                    'text-sm font-medium',
                    isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800',
                  )
                }
              >
                Tasks
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
            <Button variant="secondary" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
