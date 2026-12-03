import { useEffect, useState, type FormEvent } from 'react'
import './App.css'

interface AuthUser {
  id: string
  username: string
  email: string
  firstName: string
  lastName: string
  role: 'ADMIN' | 'USER'
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) return null
        const result: { user: AuthUser } = await response.json()
        return result.user
      })
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setMessage('')

    const formData = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.get('username'),
          password: formData.get('password'),
        }),
      })

      if (!response.ok) {
        setMessage(
          response.status === 401
            ? 'Incorrect username or password. Please try again.'
            : 'Unable to sign in right now. Please try again.',
        )
        return
      }

      const result: { user: AuthUser } = await response.json()
      setUser(result.user)
    } catch {
      setMessage('Could not reach TeamFlow. Check that the API is running.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLogout() {
    setMessage('')
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      if (response.ok) setUser(null)
      else setMessage('Could not end your session. Please try again.')
    } catch {
      setMessage('Could not reach TeamFlow. Check that the API is running.')
    }
  }

  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="TeamFlow home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
          <span>teamflow</span>
        </a>
        <div className="header-note">
          <span className="status-dot" />
          A calmer way to work together
        </div>
      </header>

      <main className="main-content">
        <div className="welcome-copy">
          <span className="eyebrow">YOUR TEAM, IN SYNC</span>
          <h1>Good work<br />starts together.</h1>
          <p>Sign in to pick up where your team left off.</p>
        </div>

        {user ? (
          <section className="login-card signed-in-card" aria-labelledby="signed-in-title">
            <div className="card-heading">
              <div className="card-icon success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m5 12 4.5 4.5L19 7" />
                </svg>
              </div>
              <div>
                <h2 id="signed-in-title">You’re signed in</h2>
                <p>Your TeamFlow account is ready.</p>
              </div>
            </div>
            <div className="account-summary">
              <span className="account-avatar" aria-hidden="true">
                {user.firstName.charAt(0).toUpperCase()}
              </span>
              <span className="account-details">
                <strong>{user.firstName} {user.lastName}</strong>
                <span>@{user.username}</span>
              </span>
              <span className="role-badge">
                {user.role === 'ADMIN' ? 'Administrator' : 'Member'}
              </span>
            </div>
            <p className="signed-in-message">The workspace dashboard will be available here soon.</p>
            <button className="logout-button" type="button" onClick={handleLogout}>
              Sign out
            </button>
            <p className="form-message" aria-live="polite">{message}</p>
          </section>
        ) : (
          <section className="login-card" aria-labelledby="login-title">
            <div className="card-heading">
              <div className="card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                  <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
                </svg>
              </div>
              <div>
                <h2 id="login-title">Welcome back</h2>
                <p>Enter your details to sign in.</p>
              </div>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                placeholder="Your username"
                autoComplete="username"
                required
              />

              <div className="password-label-row">
                <label htmlFor="password">Password</label>
                <span>Keep it private</span>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              <button type="submit" disabled={submitting || checkingSession}>
                {submitting ? 'Signing in…' : 'Sign in'}
                {!submitting && (
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M4 10h12M10 4l6 6-6 6" />
                  </svg>
                )}
              </button>
              <p className="form-message" aria-live="polite">{message}</p>
            </form>

            <div className="admin-note">
              <span className="lock-icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <rect x="4" y="8" width="12" height="9" rx="2" />
                  <path d="M7 8V5.5a3 3 0 0 1 6 0V8" />
                </svg>
              </span>
              <span>Your account is provided by your workspace administrator.</span>
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <span>© 2026 TeamFlow</span>
        <span className="footer-tagline">Less busywork. Better teamwork.</span>
      </footer>
    </div>
  )
}

export default App
