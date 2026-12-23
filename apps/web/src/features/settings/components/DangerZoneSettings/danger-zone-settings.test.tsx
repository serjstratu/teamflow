import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { deleteWorkspace, getWorkspaces } from '../../../workspaces/services/workspaces.service'
import { DangerZoneSettings } from './danger-zone-settings'

vi.mock('../../../workspaces/services/workspaces.service', () => ({
  getWorkspaces: vi.fn(),
  deleteWorkspace: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const workspace = {
  id: 'workspace-1',
  name: 'Design team',
  ownerId: 'user-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  members: [{ role: 'OWNER' as const }],
  _count: { members: 1, projects: 0 },
}

describe('DangerZoneSettings', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [workspace] })
  })

  afterEach(() => cleanup())

  it('shows the workspace and requires its name before deletion', async () => {
    const user = userEvent.setup()
    render(<DangerZoneSettings />)

    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete workspace' }))
    const confirm = dialog.getByRole('button', { name: 'Delete workspace' })
    expect(confirm).toBeDisabled()
    await user.type(dialog.getByLabelText(/Type Design team to confirm/), 'Design')
    expect(confirm).toBeDisabled()
    expect(deleteWorkspace).not.toHaveBeenCalled()
  })

  it('deletes the selected workspace and removes it from the list', async () => {
    const user = userEvent.setup()
    vi.mocked(deleteWorkspace).mockResolvedValue(undefined)
    render(<DangerZoneSettings />)

    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete workspace' }))
    await user.type(dialog.getByLabelText(/Type Design team to confirm/), workspace.name)
    await user.click(dialog.getByRole('button', { name: 'Delete workspace' }))

    await waitFor(() => expect(deleteWorkspace).toHaveBeenCalledWith(workspace.id))
    expect(await screen.findByText("You don't own any workspaces.")).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('Workspace deleted.')
  })

  it('keeps the dialog open and shows the error if deletion fails', async () => {
    const user = userEvent.setup()
    vi.mocked(deleteWorkspace).mockRejectedValue(new Error('Unable to delete'))
    render(<DangerZoneSettings />)

    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete workspace' }))
    await user.type(dialog.getByLabelText(/Type Design team to confirm/), workspace.name)
    await user.click(dialog.getByRole('button', { name: 'Delete workspace' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent('Unable to delete')
    expect(dialog.getByRole('button', { name: 'Delete workspace' })).toBeEnabled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('clears the confirmation when cancelled', async () => {
    const user = userEvent.setup()
    render(<DangerZoneSettings />)

    await user.click(await screen.findByRole('button', { name: 'Delete workspace' }))
    let dialog = within(await screen.findByRole('dialog', { name: 'Delete workspace' }))
    await user.type(dialog.getByLabelText(/Type Design team to confirm/), workspace.name)
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Delete workspace' }))
    dialog = within(await screen.findByRole('dialog', { name: 'Delete workspace' }))
    expect(dialog.getByLabelText(/Type Design team to confirm/)).toHaveValue('')
    expect(deleteWorkspace).not.toHaveBeenCalled()
  })

  it('retries loading after an error', async () => {
    const user = userEvent.setup()
    vi.mocked(getWorkspaces).mockRejectedValueOnce(new Error('Load failed'))
    render(<DangerZoneSettings />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Load failed')
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText(workspace.name)).toBeInTheDocument()
    expect(getWorkspaces).toHaveBeenCalledTimes(2)
  })

  it('shows an empty state when there are no workspaces', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [] })
    render(<DangerZoneSettings />)
    expect(await screen.findByText("You don't own any workspaces.")).toBeInTheDocument()
  })
})
