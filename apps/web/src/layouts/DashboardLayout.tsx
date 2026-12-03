import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth'
import './DashboardLayout.css'

const navigation = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Tasks', path: '/tasks' },
    { label: 'Projects', path: '/projects' },
    { label: 'Team', path: '/team' },
    { label: 'Settings', path: '/settings' },
]

export function DashboardLayout() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()
    const [isLoggingOut, setIsLoggingOut] = useState(false)
    const [error, setError] = useState('')

    async function handleLogout() {
        setError('')
        setIsLoggingOut(true)

        try {
            await logout()
            navigate('/login', { replace: true })
        } catch {
            setError('Unable to sign out. Please try again.')
        } finally {
            setIsLoggingOut(false)
        }
    }

    return (
        <div className="dashboard-layout">
            <aside className="sidebar">
                <h2>TeamFlow</h2>

                <nav>
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    {user && (
                        <div className="user-info">
                            <strong>
                                {user.firstName} {user.lastName}
                            </strong>
                            <span>{user.username}</span>
                        </div>
                    )}

                    {error && <p role="alert">{error}</p>}

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                    >
                        {isLoggingOut ? 'Signing out...' : 'Sign out'}
                    </button>
                </div>
            </aside>

            <main className="dashboard-content">
                <Outlet />
            </main>
        </div>
    )
}
