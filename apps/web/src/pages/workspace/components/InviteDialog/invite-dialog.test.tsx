import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { inviteWorkspaceMember } from '@/features/workspaces/services/workspaces.service.ts'

import { InviteDialog } from './invite-dialog.tsx'

vi.mock('@/features/workspaces/services/workspaces.service.ts', () => ({
  inviteWorkspaceMember: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

function setup() {
  const onOpenChange = vi.fn()
  const onInvited = vi.fn()
  render(
    <InviteDialog
      workspaceId="workspace-1"
      workspaceName="Design team"
      open
      onOpenChange={onOpenChange}
      onInvited={onInvited}
    />,
  )
  return { user: userEvent.setup(), onOpenChange, onInvited }
}

describe('InviteDialog', () => {
  beforeEach(() => {
    vi.mocked(inviteWorkspaceMember).mockResolvedValue(undefined)
  })

  it('invites an existing account by email', async () => {
    const { user, onOpenChange, onInvited } = setup()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Email'), 'ALEX@example.com')
    await user.click(screen.getByRole('button', { name: 'Send invitation' }))
    await waitFor(() => expect(onInvited).toHaveBeenCalledOnce())
    expect(inviteWorkspaceMember).toHaveBeenCalledWith('workspace-1', { email: 'alex@example.com' })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows an error, stays open and clears the error when the mode changes', async () => {
    vi.mocked(inviteWorkspaceMember).mockRejectedValue(new Error('User not found'))
    const { user, onOpenChange, onInvited } = setup()
    await user.type(screen.getByLabelText('Email'), 'alex@example.com')
    await user.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('User not found')
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onInvited).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'New account' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toBeInTheDocument()
  })
})
