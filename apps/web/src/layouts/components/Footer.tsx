import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from "../../features/auth/hooks/useAuth.ts";
import { LogOut } from 'lucide-react'
import './Footer.css'


export function Footer() {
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
        <footer className="sidebar-footer">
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
                <LogOut size={16} />
                {isLoggingOut ? 'Signing out...' : 'Sign out'}
            </button>
        </footer>
    )
}
