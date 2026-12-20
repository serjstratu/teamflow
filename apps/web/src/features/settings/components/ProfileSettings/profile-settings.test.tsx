import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster, toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProfileSettings } from './profile-settings'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  updateProfile: vi.fn(),
  updateUser: vi.fn(),
}))

vi.mock('../../../auth/hooks/useAuth.ts', () => ({ useAuth: mocks.useAuth }))
vi.mock('../../services/settings.service.ts', () => ({ updateProfile: mocks.updateProfile }))

const user = {
  id: 'user-1',
  username: 'john.doe',
  email: 'john@example.com',
  firstName: 'John',
  lastName: 'Doe',
  role: 'USER',
}

describe('ProfileSettings', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(toast, 'success')
    vi.spyOn(toast, 'error')
    mocks.useAuth.mockReturnValue({ user, updateUser: mocks.updateUser })
  })

  afterEach(() => {
    toast.dismiss()
    cleanup()
    vi.restoreAllMocks()
  })

  it('displays the profile and keeps email read only', () => {
    render(<ProfileSettings />)

    expect(screen.getByLabelText('First name')).toHaveValue('John')
    expect(screen.getByLabelText('Last name')).toHaveValue('Doe')
    expect(screen.getByLabelText('Username')).toHaveValue('john.doe')
    expect(screen.getByLabelText(/Email/)).toHaveValue('john@example.com')
    expect(screen.getByLabelText(/Email/)).toBeDisabled()
  })

  it('saves normalized changes and updates the displayed user', async () => {
    const browser = userEvent.setup()
    const updated = { ...user, username: 'jane.doe', firstName: 'Jane' }
    mocks.updateProfile.mockResolvedValue({ user: updated })
    render(<ProfileSettings />)

    await browser.clear(screen.getByLabelText('First name'))
    await browser.type(screen.getByLabelText('First name'), ' Jane ')
    await browser.clear(screen.getByLabelText('Username'))
    await browser.type(screen.getByLabelText('Username'), ' Jane.Doe ')
    await browser.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(mocks.updateUser).toHaveBeenCalledWith(updated))
    expect(mocks.updateProfile).toHaveBeenCalledWith({ firstName: 'Jane', lastName: 'Doe', username: 'jane.doe' })
    expect(toast.success).toHaveBeenCalledWith('Profile updated successfully.')
  })

  it('shows the service error when saving fails', async () => {
    const browser = userEvent.setup()
    mocks.updateProfile.mockRejectedValue(new Error('Unable to save profile'))
    render(<><ProfileSettings /><Toaster /></>)

    await browser.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Unable to save profile')).toBeInTheDocument()
    expect(mocks.updateUser).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('shows a fallback message for an unexpected error', async () => {
    const browser = userEvent.setup()
    mocks.updateProfile.mockRejectedValue(null)
    render(<ProfileSettings />)

    await browser.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Unable to update your profile. Please try again.'))
  })

  it('requires nonblank fields before saving', async () => {
    const browser = userEvent.setup()
    render(<ProfileSettings />)

    await browser.clear(screen.getByLabelText('First name'))
    await browser.type(screen.getByLabelText('First name'), '   ')
    await browser.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(toast.error).toHaveBeenCalledWith('Please fill in all required fields.')
    expect(mocks.updateProfile).not.toHaveBeenCalled()
  })
})
