import { useEffect, useState, type ReactNode } from 'react'
import Dashboard from './App'
import { useAuth } from './auth/useAuth'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950" dir="rtl">
      <div role="status" aria-live="polite" aria-busy="true" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-600 shadow-sm">
        <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        בודקים את ההתחברות...
      </div>
    </div>
  )
}

function Navigate({ to }: { to: string }) {
  useEffect(() => {
    if (window.location.pathname !== to) {
      window.history.replaceState({}, '', to)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [to])
  return null
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" />
  return children
}

function PublicRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (user) return <Navigate to="/" />
  return children
}

export default function AppRouter() {
  const [pathname, setPathname] = useState(window.location.pathname)

  useEffect(() => {
    const handleLocationChange = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', handleLocationChange)
    return () => window.removeEventListener('popstate', handleLocationChange)
  }, [])

  if (pathname === '/login') {
    return (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    )
  }

  if (pathname === '/register') {
    return (
      <PublicRoute>
        <RegisterPage />
      </PublicRoute>
    )
  }

  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  )
}
