import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import AuthPageLayout from './AuthPageLayout'

function getAuthErrorMessage(error: Error) {
  const message = error.message.toLowerCase()
  if (message.includes('already registered') || message.includes('already been registered')) {
    return 'כתובת האימייל כבר רשומה במערכת.'
  }
  if (message.includes('password')) return 'הסיסמה אינה עומדת בדרישות האבטחה.'
  if (message.includes('valid email')) return 'כתובת האימייל אינה תקינה.'
  if (message.includes('email rate limit')) return 'בוצעו יותר מדי ניסיונות. נסו שוב מאוחר יותר.'
  return 'הרישום נכשל. בדקו את הפרטים ונסו שוב.'
}

export default function RegisterPage() {
  const { signUp } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('יש למלא את כל השדות.')
      return
    }
    if (fullName.trim().length < 2) {
      setError('שם מלא חייב להכיל לפחות שתי אותיות.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('כתובת האימייל אינה תקינה.')
      return
    }
    if (password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים.')
      return
    }
    if (password !== confirmPassword) {
      setError('אימות הסיסמה אינו תואם לסיסמה.')
      return
    }

    setSubmitting(true)
    const { error: signUpError } = await signUp(fullName.trim(), email.trim(), password)
    setSubmitting(false)

    if (signUpError) {
      setError(getAuthErrorMessage(signUpError))
      return
    }

    setSuccess('נשלח אליכם אימייל לאישור החשבון. לאחר אישור האימייל ניתן להתחבר.')
  }

  return (
    <AuthPageLayout title="יצירת חשבון" subtitle="הצטרפו ל־DocuSmart לניהול מסמכים חכם">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            {success}
          </div>
        )}

        {[
          { id: 'fullName', label: 'שם מלא', type: 'text', value: fullName, setter: setFullName, autocomplete: 'name' },
          { id: 'email', label: 'כתובת אימייל', type: 'email', value: email, setter: setEmail, autocomplete: 'email' },
          { id: 'password', label: 'סיסמה', type: 'password', value: password, setter: setPassword, autocomplete: 'new-password' },
          { id: 'confirmPassword', label: 'אימות סיסמה', type: 'password', value: confirmPassword, setter: setConfirmPassword, autocomplete: 'new-password' },
        ].map((field) => (
          <div key={field.id}>
            <label htmlFor={field.id} className="mb-2 block text-sm font-bold text-slate-700">{field.label}</label>
            <input
              id={field.id}
              type={field.type}
              autoComplete={field.autocomplete}
              value={field.value}
              onChange={(event) => field.setter(event.target.value)}
              className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
            />
          </div>
        ))}

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'יוצרים חשבון...' : 'הרשמה'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        כבר יש לכם חשבון?{' '}
        <button
          type="button"
          onClick={() => {
            window.history.pushState({}, '', '/login')
            window.dispatchEvent(new PopStateEvent('popstate'))
          }}
          className="font-bold text-indigo-600 hover:text-indigo-800"
        >
          התחברות
        </button>
      </p>
    </AuthPageLayout>
  )
}
