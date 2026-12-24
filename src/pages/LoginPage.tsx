import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import AuthPageLayout from './AuthPageLayout'

function getAuthErrorMessage(error: Error) {
  const message = error.message.toLowerCase()
  if (message.includes('invalid login credentials')) return 'כתובת האימייל או הסיסמה אינם נכונים.'
  if (message.includes('email not confirmed')) return 'יש לאשר את כתובת האימייל לפני כניסה.'
  if (message.includes('email rate limit')) return 'בוצעו יותר מדי ניסיונות. נסו שוב מאוחר יותר.'
  return 'התחברות נכשלה. בדקו את הפרטים ונסו שוב.'
}

function getGoogleAuthErrorMessage(error: Error) {
  const message = error.message.toLowerCase()
  if (message.includes('provider') || message.includes('google')) {
    return 'לא ניתן להתחבר באמצעות Google כרגע. בדקו שהספק מוגדר כראוי ונסו שוב.'
  }
  if (message.includes('redirect')) {
    return 'כתובת החזרה אינה מאושרת. יש לבדוק את הגדרות ההפניה ב־Supabase.'
  }
  return 'ההתחברות באמצעות Google נכשלה. נסו שוב.'
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4 6.1l6.5 5c3.8-3.5 6.1-8.7 6.1-14.8Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.5-5c-1.8 1.2-4.2 2-7 2-5.3 0-9.8-3.6-11.4-8.4l-6.8 5.2C8.6 39.5 15.7 44 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.8c-.4-1.2-.6-2.5-.6-3.8s.2-2.6.6-3.8l-6.8-5.2C4.7 17.8 4 20.8 4 24s.7 6.2 1.8 9l6.8-5.2Z" />
      <path fill="#EA4335" d="M24 11.8c3 0 5.7 1.1 7.8 3.2l5.8-5.8C34.1 5.8 29.5 4 24 4c-8.3 0-15.4 4.5-18.2 11l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  )
}

export default function LoginPage() {
  const { signIn, signInWithGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleSubmitting, setGoogleSubmitting] = useState(false)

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
    try {
      const { error: signInError } = await signIn(email.trim(), password)
      if (signInError) setError(getAuthErrorMessage(signInError))
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? getAuthErrorMessage(signInError)
          : 'התחברות נכשלה. בדקו את הפרטים ונסו שוב.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setGoogleSubmitting(true)

    try {
      const { error: googleSignInError } = await signInWithGoogle()
      if (googleSignInError) setError(getGoogleAuthErrorMessage(googleSignInError))
    } catch (googleSignInError) {
      setError(
        googleSignInError instanceof Error
          ? getGoogleAuthErrorMessage(googleSignInError)
          : 'ההתחברות באמצעות Google נכשלה. נסו שוב.',
      )
    } finally {
      setGoogleSubmitting(false)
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
          disabled={submitting || googleSubmitting}
          className="h-12 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'מתחברים...' : 'כניסה'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => void handleGoogleSignIn()}
        disabled={submitting || googleSubmitting}
        aria-busy={googleSubmitting}
        className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <GoogleIcon />
        <span>{googleSubmitting ? 'מתחברים באמצעות Google...' : 'התחברות באמצעות Google'}</span>
      </button>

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
