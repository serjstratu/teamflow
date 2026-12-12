import {cleanup, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'

import { setPassword, verifyEmail } from '../../features/auth/services/auth.service'
import ActivatePage from './activate-page.tsx'

vi.mock('../../features/auth/services/auth.service', () => ({
    setPassword: vi.fn(),
    verifyEmail: vi.fn(),
}))

function renderPage(token?: string) {
    const search = token ? `?token=${token}` : ''

    return render(
        <MemoryRouter initialEntries={[`/activate${search}`]}>
            <ActivatePage />
        </MemoryRouter>,
    )
}

describe('ActivatePage', () => {
    beforeEach(() => {
        vi.mocked(verifyEmail).mockResolvedValue(undefined)
        vi.mocked(setPassword).mockResolvedValue(undefined)
    })

    afterEach(() => {
        cleanup()
        vi.clearAllMocks()
    })

    describe('initial state', () => {
        it('should render activation page', () => {
            renderPage('valid-token')

            expect(screen.getByTestId('activation-page')).toBeInTheDocument()
            expect(screen.getByTestId('activation-card')).toBeInTheDocument()
        })

        it('should show checking state while verifying token', async () => {
            vi.mocked(verifyEmail).mockReturnValue(new Promise(() => {}))

            renderPage('valid-token')

            await waitFor(() => {
                expect(verifyEmail).toHaveBeenCalledWith('valid-token')
            })

            expect(screen.getByTestId('activation-checking')).toBeInTheDocument()
            expect(screen.getByRole('heading', {
                name: 'Checking your invitation',
            })).toBeInTheDocument()
        })

        it('should show invalid state when token is missing', () => {
            renderPage()

            expect(screen.getByTestId('activation-invalid')).toBeInTheDocument()
            expect(verifyEmail).not.toHaveBeenCalled()
        })
    })

    describe('email verification', () => {
        it('should show password form when token is valid', async () => {
            renderPage('valid-token')

            expect(await screen.findByRole('heading', {
                name: 'Set your password',
            })).toBeInTheDocument()

            expect(verifyEmail).toHaveBeenCalledWith('valid-token')
            expect(screen.getByLabelText('Password')).toBeInTheDocument()
            expect(screen.getByLabelText('Confirm password')).toBeInTheDocument()
        })

        it('should show invalid state when token verification fails', async () => {
            vi.mocked(verifyEmail).mockRejectedValue(
                new Error('This activation link has expired.'),
            )

            renderPage('expired-token')

            expect(await screen.findByTestId('activation-invalid'))
                .toBeInTheDocument()

            expect(screen.getByText('This activation link has expired.'))
                .toBeInTheDocument()
        })

        it('should show fallback error when verification fails with unknown error', async () => {
            vi.mocked(verifyEmail).mockRejectedValue('unknown error')

            renderPage('invalid-token')

            expect(await screen.findByTestId('activation-invalid'))
                .toBeInTheDocument()

            expect(screen.getByText(
                'This activation link is invalid or expired.',
            )).toBeInTheDocument()
        })
    })

    describe('password activation', () => {
        it('should activate account when passwords match', async () => {
            const user = userEvent.setup()

            renderPage('valid-token')

            await screen.findByRole('heading', {
                name: 'Set your password',
            })

            await user.type(screen.getByLabelText('Password'), 'password123')
            await user.type(
                screen.getByLabelText('Confirm password'),
                'password123',
            )

            await user.click(screen.getByRole('button', {
                name: /activate account/i,
            }))

            expect(setPassword).toHaveBeenCalledWith(
                'valid-token',
                'password123',
            )

            expect(await screen.findByTestId('activation-complete'))
                .toBeInTheDocument()

            expect(screen.getByRole('heading', {
                name: 'Your account is ready',
            })).toBeInTheDocument()
        })

        it('should not activate account when passwords do not match', async () => {
            const user = userEvent.setup()

            renderPage('valid-token')

            await screen.findByRole('heading', {
                name: 'Set your password',
            })

            await user.type(screen.getByLabelText('Password'), 'password123')
            await user.type(
                screen.getByLabelText('Confirm password'),
                'different123',
            )

            await user.click(screen.getByRole('button', {
                name: /activate account/i,
            }))

            expect(screen.getByRole('alert')).toHaveTextContent(
                'Passwords do not match.',
            )

            expect(setPassword).not.toHaveBeenCalled()
        })

        it('should show error when setting password fails', async () => {
            const user = userEvent.setup()

            vi.mocked(setPassword).mockRejectedValue(
                new Error('Unable to set password.'),
            )

            renderPage('valid-token')

            await screen.findByRole('heading', {
                name: 'Set your password',
            })

            await user.type(screen.getByLabelText('Password'), 'password123')
            await user.type(
                screen.getByLabelText('Confirm password'),
                'password123',
            )

            await user.click(screen.getByRole('button', {
                name: /activate account/i,
            }))

            expect(await screen.findByRole('alert'))
                .toHaveTextContent('Unable to set password.')

            expect(screen.queryByTestId('activation-complete'))
                .not.toBeInTheDocument()
        })

        it('should show fallback error when setting password fails unexpectedly', async () => {
            const user = userEvent.setup()

            vi.mocked(setPassword).mockRejectedValue('unknown error')

            renderPage('valid-token')

            await screen.findByRole('heading', {
                name: 'Set your password',
            })

            await user.type(screen.getByLabelText('Password'), 'password123')
            await user.type(
                screen.getByLabelText('Confirm password'),
                'password123',
            )

            await user.click(screen.getByRole('button', {
                name: /activate account/i,
            }))

            expect(await screen.findByRole('alert'))
                .toHaveTextContent(
                    'Unable to set your password. Please try again.',
                )
        })
    })
})
