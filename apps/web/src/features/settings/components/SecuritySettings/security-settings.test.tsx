import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster, toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SecuritySettings } from './security-settings'

const mocks = vi.hoisted(() => ({
    changePassword: vi.fn(),
}))

vi.mock('../../services/settings.service.ts', () => ({
    changePassword: mocks.changePassword,
}))

describe('SecuritySettings', () => {
    beforeEach(() => {
        vi.resetAllMocks()
        vi.spyOn(toast, 'success')
        vi.spyOn(toast, 'error')
    })

    afterEach(() => {
        toast.dismiss()
        cleanup()
        vi.restoreAllMocks()
    })

    it('displays all password fields and hides passwords by default', () => {
        render(<SecuritySettings />)

        expect(screen.getByLabelText('Current password')).toHaveAttribute('type', 'password')
        expect(screen.getByLabelText('New password')).toHaveAttribute('type', 'password')
        expect(screen.getByLabelText('Confirm new password')).toHaveAttribute('type', 'password')

        expect(screen.getByText('Password must contain at least 8 characters.')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Change password' })).toBeInTheDocument()
    })

    it('changes password successfully and clears all fields', async () => {
        const browser = userEvent.setup()
        mocks.changePassword.mockResolvedValue(undefined)

        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'OldPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'NewPassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        await waitFor(() => {
            expect(mocks.changePassword).toHaveBeenCalledWith({
                currentPassword: 'OldPassword123',
                newPassword: 'NewPassword123',
            })
        })

        expect(screen.getByLabelText('Current password')).toHaveValue('')
        expect(screen.getByLabelText('New password')).toHaveValue('')
        expect(screen.getByLabelText('Confirm new password')).toHaveValue('')

        expect(toast.success).toHaveBeenCalledWith('Password changed successfully.')
        expect(screen.getByRole('button', { name: 'Change password' })).toBeEnabled()
    })

    it('rejects passwords shorter than 8 characters', () => {
        render(<SecuritySettings />)

        fireEvent.change(screen.getByLabelText('Current password'), {
            target: { value: 'OldPassword123' },
        })

        fireEvent.change(screen.getByLabelText('New password'), {
            target: { value: 'Short12' },
        })

        fireEvent.change(screen.getByLabelText('Confirm new password'), {
            target: { value: 'Short12' },
        })

        fireEvent.submit(screen.getByLabelText('Current password').closest('form')!)

        expect(toast.error).toHaveBeenCalledWith(
            'New password must be between 8 and 1024 characters.',
        )
        expect(mocks.changePassword).not.toHaveBeenCalled()
    })

    it('rejects passwords longer than 1024 characters', () => {
        render(<SecuritySettings />)

        fireEvent.change(screen.getByLabelText('Current password'), {
            target: { value: 'OldPassword123' },
        })

        fireEvent.change(screen.getByLabelText('New password'), {
            target: { value: 'a'.repeat(1025) },
        })

        fireEvent.change(screen.getByLabelText('Confirm new password'), {
            target: { value: 'a'.repeat(1025) },
        })

        fireEvent.submit(screen.getByLabelText('Current password').closest('form')!)

        expect(toast.error).toHaveBeenCalledWith(
            'New password must be between 8 and 1024 characters.',
        )
        expect(mocks.changePassword).not.toHaveBeenCalled()
    })

    it('rejects passwords that do not match', async () => {
        const browser = userEvent.setup()
        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'OldPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'DifferentPassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        expect(toast.error).toHaveBeenCalledWith('New passwords do not match.')
        expect(mocks.changePassword).not.toHaveBeenCalled()
    })

    it('rejects a new password identical to the current password', async () => {
        const browser = userEvent.setup()
        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'SamePassword123')
        await browser.type(screen.getByLabelText('New password'), 'SamePassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'SamePassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        expect(toast.error).toHaveBeenCalledWith(
            'New password must be different from the current password.',
        )
        expect(mocks.changePassword).not.toHaveBeenCalled()
    })

    it('shows the service error when changing password fails', async () => {
        const browser = userEvent.setup()
        mocks.changePassword.mockRejectedValue(new Error('Current password is incorrect.'))

        render(
            <>
                <SecuritySettings />
                <Toaster />
            </>,
        )

        await browser.type(screen.getByLabelText('Current password'), 'WrongPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'NewPassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        expect(await screen.findByText('Current password is incorrect.')).toBeInTheDocument()
        expect(screen.getByLabelText('Current password')).toHaveValue('WrongPassword123')
        expect(screen.getByLabelText('New password')).toHaveValue('NewPassword123')
        expect(screen.getByRole('button', { name: 'Change password' })).toBeEnabled()
    })

    it('shows a fallback message for an unexpected error', async () => {
        const browser = userEvent.setup()
        mocks.changePassword.mockRejectedValue(null)

        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'OldPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'NewPassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
                'Unable to change your password. Please try again.',
            )
        })
    })

    it('disables the submit button while changing password', async () => {
        const browser = userEvent.setup()

        let resolveChangePassword!: () => void

        mocks.changePassword.mockImplementation(
            () =>
                new Promise<void>((resolve) => {
                    resolveChangePassword = resolve
                }),
        )

        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'OldPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'NewPassword123')

        await browser.click(screen.getByRole('button', { name: 'Change password' }))

        expect(screen.getByRole('button', { name: 'Updating...' })).toBeDisabled()

        expect(mocks.changePassword).toHaveBeenCalledTimes(1)

        resolveChangePassword()

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Change password' })).toBeEnabled()
        })

        expect(toast.success).toHaveBeenCalledWith('Password changed successfully.')
    })

    it('prevents duplicate submissions while changing password', async () => {
        const browser = userEvent.setup()

        let resolveChangePassword!: () => void

        mocks.changePassword.mockImplementation(
            () =>
                new Promise<void>((resolve) => {
                    resolveChangePassword = resolve
                }),
        )

        render(<SecuritySettings />)

        await browser.type(screen.getByLabelText('Current password'), 'OldPassword123')
        await browser.type(screen.getByLabelText('New password'), 'NewPassword123')
        await browser.type(screen.getByLabelText('Confirm new password'), 'NewPassword123')

        const form = screen.getByLabelText('Current password').closest('form')!

        fireEvent.submit(form)
        fireEvent.submit(form)

        expect(mocks.changePassword).toHaveBeenCalledTimes(1)

        resolveChangePassword()

        await waitFor(() => {
            expect(screen.getByRole('button', { name: 'Change password' })).toBeEnabled()
        })
    })
})
