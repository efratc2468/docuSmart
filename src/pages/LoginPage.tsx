import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import AuthPageLayout from './AuthPageLayout'

function getAuthErrorMessage(error: Error) {
  const message = error.message.toLowerCase()
  if (message.includes('invalid login credentials')) return 'כתובת האימייל או הסיסמה אינם נכונים.'
  if (message.includes('email not confirmed')) return 'יש לאשר את כתובת האימייל לפני כניסה.'
  if (message.includes('email rate limit')) return 'בוצעו יותר מדי ניסיונות. נסו שוב מאוחר יותר.'
  return 'התחברות נכשלה. בדקו את הפרטים ונסו שוב.'
}

export default function LoginPage() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('יש למלא כתובת אימייל וסיסמה.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('כתובת האימייל אינה תקינה.')
      return
    }

    setSubmitting(true)
    const { error: signInError } = await signIn(email.trim(), password)
    setSubmitting(false)

    if (signInError) {
      setError(getAuthErrorMessage(signInError))
    }
  }

  return (
    <AuthPageLayout title="כניסה לחשבון" subtitle="התחברו למסמכים האישיים שלכם">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-bold text-slate-700">כתובת אימייל</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">סיסמה</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'מתחברים...' : 'כניסה'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        אין לכם חשבון?{' '}
        <button
          type="button"
          onClick={() => {
            window.history.pushState({}, '', '/register')
            window.dispatchEvent(new PopStateEvent('popstate'))
          }}
          className="font-bold text-indigo-600 hover:text-indigo-800"
        >
          הרשמו עכשיו
        </button>
      </p>
    </AuthPageLayout>
  )
}
