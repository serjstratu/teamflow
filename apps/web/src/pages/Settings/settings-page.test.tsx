import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SettingsPage } from './settings-page'

vi.mock('../../features/settings/components', () => ({
  ProfileSettings: () => <div>Profile settings content</div>,
  SecuritySettings: () => <div>Security settings content</div>,
  DangerZoneSettings: () => <div>Danger zone content</div>,
}))

describe('SettingsPage', () => {
  afterEach(() => cleanup())

  it('opens the danger zone and allows returning to the profile', async () => {
    const user = userEvent.setup()
    render(<SettingsPage />)

    expect(screen.getByText('Profile settings content')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Danger zone' }))
    expect(screen.getByText('Danger zone content')).toBeInTheDocument()
    expect(screen.queryByText('Profile settings content')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Profile' }))
    expect(screen.getByText('Profile settings content')).toBeInTheDocument()
  })
})
