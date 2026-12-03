import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth.ts'
import './LoginPage.css'

export function LoginPage() {
    const { login } = useAuth()
    const navigate = useNavigate()

    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        setError('')
        setIsSubmitting(true)

        try {
            await login({ username, password })
            navigate('/dashboard', { replace: true })
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : 'Something went wrong. Please try again.',
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="page-shell">
            <header className="site-header">
                <a href="/login" className="brand">
                    <span className="brand-mark">
                        <span />
                        <span />
                        <span />
                        <span />
                    </span>
                    TeamFlow
                </a>

                <div className="header-note">
                    <span className="status-dot" />
                    Your workspace, organized
                </div>
            </header>

            <main className="main-content">
                <section className="welcome-copy">
                    <span className="eyebrow">WORK SMARTER TOGETHER</span>
                    <h1>Everything your team needs to move forward.</h1>
                    <p>
                        Plan projects, manage tasks, and keep your team
                        connected in one place.
                    </p>
                </section>

                <section className="login-card">
                    <div className="card-heading">
                        <div className="card-icon">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <path d="M12 3v18M3 12h18" />
                            </svg>
                        </div>

                        <div>
                            <h2>Welcome back</h2>
                            <p>Sign in to continue to your workspace.</p>
                        </div>
                    </div>

                    <form className="login-form" onSubmit={handleSubmit}>
                        <label htmlFor="username">Username</label>
                        <input
                            id="username"
                            name="username"
                            type="text"
                            placeholder="Enter your username"
                            autoComplete="username"
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            required
                            disabled={isSubmitting}
                        />

                        <div className="password-label-row">
                            <label htmlFor="password">Password</label>
                        </div>

                        <input
                            id="password"
                            name="password"
                            type="password"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            disabled={isSubmitting}
                        />

                        <p className="form-message" role="alert" aria-live="polite">
                            {error}
                        </p>

                        <button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Signing in...' : 'Sign in'}
                            <span aria-hidden="true">→</span>
                        </button>
                    </form>

                    <div className="admin-note">
                        <span className="lock-icon">
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <rect x="5" y="10" width="14" height="11" rx="2" />
                                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                            </svg>
                        </span>
                        Your account is protected by secure authentication.
                    </div>
                </section>
            </main>

            <footer className="site-footer">
                <span>© 2026 TeamFlow</span>
                <span className="footer-tagline">
                    Built for teams that get things done.
                </span>
            </footer>
        </div>
    )
}
