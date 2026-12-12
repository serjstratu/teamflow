import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { setPassword, verifyEmail } from '../../features/auth/services/auth.service'
import './activate-page.css'

type ActivationState = 'checking' | 'ready' | 'invalid' | 'complete'

function ActivatePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [state, setState] = useState<ActivationState>(() => (token ? 'checking' : 'invalid'))
  const [error, setError] = useState('')
  const [password, setPasswordValue] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    if (!token) {
      return
    }

    verifyEmail(token)
      .then(() => {
        if (active) setState('ready')
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'This activation link is invalid or expired.')
          setState('invalid')
        }
      })

    return () => {
      active = false
    }
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      await setPassword(token, password)
      setState('complete')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to set your password. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="activation-shell" data-testid="activation-page">
      <header className="activation-header">
        <Link to="/login" className="activation-brand" aria-label="TeamFlow sign in">
          <span className="activation-brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          TeamFlow
        </Link>
        <span className="activation-header-note">Your workspace, organized</span>
      </header>

      <main className="activation-main">
        <section className="activation-intro">
          <span className="activation-eyebrow">WELCOME TO TEAMFLOW</span>
          <h1>Let’s get your account ready.</h1>
          <p>Confirm your email and choose a password to join your team workspace.</p>
        </section>

        <section className="activation-card" data-testid='activation-card' aria-live="polite">
          {state === 'checking' && (
            <div className="activation-state" data-testid='activation-checking' role="status">
              <span className="activation-spinner" />
              <h2>Checking your invitation</h2>
              <p>Please wait while we verify your activation link.</p>
            </div>
          )}

          {state === 'ready' && (
            <>
              <div className="activation-card-heading">
                <div className="activation-icon" aria-hidden="true">✓</div>
                <div>
                  <h2>Set your password</h2>
                  <p>Your email is confirmed. Create a password to activate your account.</p>
                </div>
              </div>
              <form className="activation-form" onSubmit={handleSubmit} data-testid="activation-form">
                <label htmlFor="activation-password">Password</label>
                <input
                  id="activation-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={1024}
                  required
                  value={password}
                  onChange={(event) => setPasswordValue(event.target.value)}
                  disabled={isSubmitting}
                />
                <label htmlFor="activation-confirm-password">Confirm password</label>
                <input
                  id="activation-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={1024}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={isSubmitting}
                />
                <p className="activation-error" role="alert" data-testid="activation-error">{error}</p>
                <button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Activating account…' : 'Activate account'}
                  <span aria-hidden="true">→</span>
                </button>
              </form>
            </>
          )}

          {state === 'invalid' && (
            <div className="activation-state" data-testid="activation-invalid">
              <div className="activation-icon activation-icon-error" aria-hidden="true">!</div>
              <h2>Activation link unavailable</h2>
              <p>{error || 'This link is missing, invalid, or has expired.'}</p>
              <Link className="activation-link-button" to="/login">Go to sign in</Link>
            </div>
          )}

          {state === 'complete' && (
            <div className="activation-state" data-testid="activation-complete">
              <div className="activation-icon" aria-hidden="true">✓</div>
              <h2>Your account is ready</h2>
              <p>Your password has been set. You can now sign in to TeamFlow.</p>
              <Link className="activation-link-button" to="/login">Go to sign in</Link>
            </div>
          )}
        </section>
      </main>

      <footer className="activation-footer">
        <span>© 2026 TeamFlow</span>
        <span>Built for teams that get things done.</span>
      </footer>
    </div>
  )
}

export default ActivatePage
