import { afterEach, describe, expect, it, vi } from 'vitest'
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {MemoryRouter, Route, Routes} from 'react-router-dom'

import LoginPage from './login-page.tsx'

const mocks = vi.hoisted(() => ({
    login: vi.fn(),
}))

vi.mock('../../features/auth/hooks/useAuth.ts', () => ({
    useAuth: () => ({
        login: mocks.login,
    }),
}))

function renderLoginPage() {
    return render(
        <MemoryRouter initialEntries={['/login']}>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
            </Routes>
        </MemoryRouter>,
    )
}

describe('LoginPage', () => {
    afterEach(() => {
        cleanup()
    })
    it('should render login form', () => {
        renderLoginPage()

        expect(screen.getByTestId('login-form')).toBeInTheDocument()
        expect(screen.getByTestId('username-input')).toBeInTheDocument()
        expect(screen.getByTestId('password-input')).toBeInTheDocument()
        expect(screen.getByTestId('login-submit')).toBeInTheDocument()
    })

    it('should update username and password inputs', () => {
        renderLoginPage()

        const usernameInput = screen.getByTestId('username-input')
        const passwordInput = screen.getByTestId('password-input')

        fireEvent.change(usernameInput, { target: { value: 'testuser' } })
        fireEvent.change(passwordInput, { target: { value: 'password123' } })

        expect(usernameInput).toHaveValue('testuser')
        expect(passwordInput).toHaveValue('password123')
    })

    it('should require username and password', () => {
        renderLoginPage()

        expect(screen.getByTestId('username-input')).toBeRequired()
        expect(screen.getByTestId('password-input')).toBeRequired()
    })

    it('should login with entered credentials', async () => {
        mocks.login.mockResolvedValueOnce(undefined)

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'password123' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        expect(mocks.login).toHaveBeenCalledWith({
            username: 'testuser',
            password: 'password123',
        })
    })

    it('should redirect to dashboard after successful login', async () => {
        mocks.login.mockResolvedValueOnce(undefined)

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'password123' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        expect(await screen.findByText('Dashboard page')).toBeInTheDocument()
    })

    it('should display error when login fails', async () => {
        mocks.login.mockRejectedValueOnce(new Error('Invalid credentials'))

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'wrongpassword' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    })

    it('should display fallback error when login fails with unknown error', async () => {
        mocks.login.mockRejectedValueOnce('Unknown error')

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'password123' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Something went wrong. Please try again.',
        )
    })

    it('should disable inputs and submit button while login is pending', async () => {
        let resolveLogin!: () => void

        mocks.login.mockReturnValueOnce(
            new Promise<void>((resolve) => {
                resolveLogin = resolve
            }),
        )

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'password123' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        expect(screen.getByTestId('username-input')).toBeDisabled()
        expect(screen.getByTestId('password-input')).toBeDisabled()
        expect(screen.getByTestId('login-submit')).toBeDisabled()
        expect(screen.getByTestId('login-submit')).toHaveTextContent('Signing in...')

        resolveLogin()
    })

    it('should enable inputs and submit button after login fails', async () => {
        mocks.login.mockRejectedValueOnce(new Error('Invalid credentials'))

        renderLoginPage()

        fireEvent.change(screen.getByTestId('username-input'), {
            target: { value: 'testuser' },
        })
        fireEvent.change(screen.getByTestId('password-input'), {
            target: { value: 'password123' },
        })
        fireEvent.click(screen.getByTestId('login-submit'))

        await screen.findByRole('alert')

        expect(screen.getByTestId('username-input')).toBeEnabled()
        expect(screen.getByTestId('password-input')).toBeEnabled()
        expect(screen.getByTestId('login-submit')).toBeEnabled()
    })
})