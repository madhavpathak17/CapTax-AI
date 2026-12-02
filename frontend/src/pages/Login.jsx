import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  FileCheck2,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const workspaceFeatures = [
  {
    icon: BarChart3,
    title: 'Capital gains insights',
    description: 'Understand your realized gains and losses.',
  },
  {
    icon: FileCheck2,
    title: 'Tax-ready organization',
    description: 'Keep transactions and asset details together.',
  },
]

function getLoginError(error) {
  const status = error.response?.status
  const detail = error.response?.data?.detail

  if (!error.response) {
    return 'Can’t reach the CapTax AI API. Make sure the backend is running at http://127.0.0.1:8000, then try again.'
  }

  if (status === 401) {
    return 'The email or password doesn’t match an account. Check your details or reset your password.'
  }

  if (status === 503 || detail === 'Database is not connected.') {
    return 'Sign-in is temporarily unavailable because the backend cannot connect to its database. Please try again when the service is available.'
  }

  if (status >= 500) {
    return 'The CapTax AI service encountered an error. Check that the backend is running and its database is connected, then try again.'
  }

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg)
      .filter(Boolean)
      .join(' ')
  }

  return 'We couldn’t sign you in right now. Please try again.'
}

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      })

      navigate('/dashboard')
    } catch (loginError) {
      setError(getLoginError(loginError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page min-h-screen px-5 py-6 text-[var(--text-primary)] sm:px-8 lg:px-10">
      <header className="mx-auto flex max-w-7xl items-center justify-between">
        <Link to="/" className="group inline-flex items-center gap-3 rounded-xl">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] text-[var(--accent)] shadow-sm transition group-hover:border-[var(--accent)]/40">
            <ShieldCheck size={21} />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight">
              CapTax <span className="text-[var(--accent)]">AI</span>
            </span>
            <span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Investment tax workspace
            </span>
          </span>
        </Link>

        <p className="hidden text-sm text-[var(--text-secondary)] sm:block">
          New to CapTax AI?{' '}
          <Link
            to="/register"
            className="font-semibold text-[var(--accent)] transition hover:opacity-80"
          >
            Create an account
          </Link>
        </p>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-7rem)] max-w-6xl items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <section className="hidden max-w-xl lg:block">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)]">
            <LockKeyhole size={14} />
            Your workspace, all in one place
          </div>

          <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.05em]">
            Welcome back to a clearer view of your investments.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-[var(--text-secondary)]">
            Sign in to review transactions, understand capital gains, and keep
            your investment tax information organized.
          </p>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {workspaceFeatures.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)]/80 p-4 shadow-sm backdrop-blur"
              >
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon size={18} />
                </span>
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="mt-1.5 text-xs leading-5 text-[var(--text-muted)]">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-7 text-center lg:text-left">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] text-[var(--accent)] lg:mx-0">
              <LockKeyhole size={21} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Secure account access
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              Sign in with the email and password linked to your account.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            aria-busy={loading}
            className="auth-card rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)]/95 p-6 shadow-sm sm:p-8"
          >
            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm leading-5 text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[var(--accent)] transition hover:opacity-80"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 pr-12 text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-r-xl text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70 dark:text-[#062116]"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in to your workspace
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <div className="mt-5 flex items-start justify-center gap-2 text-center text-xs leading-5 text-[var(--text-muted)]">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <p>Your password is never shown unless you choose to reveal it.</p>
            </div>

            <p className="mt-6 border-t border-[var(--border-secondary)] pt-5 text-center text-sm text-[var(--text-secondary)] sm:hidden">
              New to CapTax AI?{' '}
              <Link
                to="/register"
                className="font-semibold text-[var(--accent)] transition hover:opacity-80"
              >
                Create an account
              </Link>
            </p>
          </form>

          <p className="mt-5 text-center text-xs leading-5 text-[var(--text-muted)]">
            By continuing, you’ll access your personal investment tax workspace.
          </p>
        </section>
      </main>
    </div>
  )
}

export default Login
