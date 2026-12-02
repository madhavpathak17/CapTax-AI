import { useEffect, useState } from 'react'
import { LoaderCircle, Save, UserRound, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getApiErrorMessage } from '../../services/api'

export default function ProfileDialog({ user, onClose }) {
  const { updateProfile } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [username, setUsername] = useState(user?.username || '')
  const [mobile, setMobile] = useState(user?.mobile || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, saving])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      await updateProfile({
        name: name.trim(),
        username: username.trim(),
        mobile: mobile.trim(),
      })
      setSaving(false)
      onClose()
    } catch (requestError) {
      setError(getApiErrorMessage(
        requestError,
        requestError.response
          ? 'Your profile could not be updated. Please try again.'
          : 'Could not reach the server. Check your connection and try again.',
      ))
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="auth-card w-full max-w-lg rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 text-[var(--text-primary)] shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <UserRound size={20} />
            </span>
            <div>
              <h2 id="profile-dialog-title" className="text-xl font-semibold tracking-tight">
                Edit your profile
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Update the details shown in your workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close profile editor"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Full name
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              minLength={2}
              maxLength={100}
              required
              className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
            />
          </div>

          <div>
            <label htmlFor="profile-username" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Username
            </label>
            <input
              id="profile-username"
              value={username}
              onChange={(event) => setUsername(event.target.value.replace(/\s/g, ''))}
              autoComplete="username"
              minLength={3}
              maxLength={30}
              pattern="[A-Za-z0-9_.\-]+"
              title="Use letters, numbers, underscores, dots, and hyphens."
              required
              className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
            />
          </div>

          <div>
            <label htmlFor="profile-mobile" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Mobile number
            </label>
            <input
              id="profile-mobile"
              type="tel"
              value={mobile}
              onChange={(event) => setMobile(event.target.value.replace(/[^0-9+() -]/g, ''))}
              autoComplete="tel"
              minLength={10}
              maxLength={16}
              required
              className="w-full rounded-xl border border-[var(--border-primary)] bg-[var(--surface-secondary)] px-4 py-3 outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-[var(--text-secondary)]">
              Account email
            </label>
            <input
              id="profile-email"
              type="email"
              value={user?.email || ''}
              readOnly
              className="w-full cursor-not-allowed rounded-xl border border-[var(--border-primary)] bg-[var(--surface-hover)] px-4 py-3 text-[var(--text-muted)]"
            />
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Email is used to sign in and can’t be changed here.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-secondary)] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[var(--border-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#062116]"
            >
              {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
