import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest'
import { act, render, screen } from '@testing-library/react'

import { AuthProvider } from './AuthProvider'

import {
    getCurrentUser,
    login as loginRequest,
    logout as logoutRequest,
} from '../services/auth.service'

import type { AuthUser } from '../types/auth.types'
import {useAuth} from "../hooks/useAuth.ts";

vi.mock('../services/auth.service', () => ({
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
}))

const mockUser: AuthUser = {
    id: '1',
    username: 'admin',
    email: 'admin@teamflow.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN',
}

function AuthConsumer() {
    const { user, isAuthenticated, isLoading, login, logout } = useAuth()

    async function handleLogin() {
        try {
            await login({
                username: 'admin',
                password: 'password',
            })
        } catch {
            console.log('error')
        }
    }

    async function handleLogout() {
        try {
            await logout()
        } catch {
            console.log('error')
        }
    }

    return (
        <div>
            <p data-testid="loading">{String(isLoading)}</p>
            <p data-testid="authenticated">{String(isAuthenticated)}</p>
            <p data-testid="username">{user?.username ?? 'none'}</p>

            <button onClick={handleLogin}>Login</button>
            <button onClick={handleLogout}>Logout</button>
        </div>
    )
}

function renderAuthProvider() {
    return render(
        <AuthProvider>
            <AuthConsumer />
        </AuthProvider>,
    )
}

describe('AuthProvider', () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockRejectedValue(
            new Error('Unauthorized'),
        )
        vi.mocked(loginRequest).mockResolvedValue({ user: mockUser })
        vi.mocked(logoutRequest).mockResolvedValue()
    })

    afterEach(() => {
        vi.clearAllMocks()
    })

    it('should show loading while checking the current session', async () => {
        let resolveSession!: (value: { user: AuthUser }) => void

        vi.mocked(getCurrentUser).mockReturnValue(
            new Promise((resolve) => {
                resolveSession = resolve
            }),
        )

        renderAuthProvider()

        expect(screen.getByTestId('loading')).toHaveTextContent('true')

        await act(async () => {
            resolveSession({ user: mockUser })
        })

        expect(screen.getByTestId('loading')).toHaveTextContent('false')
    })
})