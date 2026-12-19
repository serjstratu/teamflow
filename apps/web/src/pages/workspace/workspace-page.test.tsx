import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuth } from '../../features/auth/hooks/useAuth'
import {
  getWorkspace,
  inviteWorkspaceMember,
} from '../../features/workspaces/services/workspaces.service'
import { WorkspacePage } from './workspace-page.tsx'

vi.mock('../../features/auth/hooks/useAuth', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../../features/workspaces/services/workspaces.service', () => ({
  getWorkspace: vi.fn(),
  inviteWorkspaceMember: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const workspace = {
  id: 'workspace-1',
  name: 'Design team',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ownerId: 'owner-1',
  owner: {
    id: 'owner-1',
    username: 'serj',
    firstName: 'Serj',
    lastName: 'Owner',
  },
  members: [
    {
      id: 'membership-1',
      role: 'OWNER' as const,
      createdAt: '2026-12-01T10:00:00.000Z',
      user: {
        id: 'owner-1',
        username: 'serj',
        firstName: 'Serj',
        lastName: 'Owner',
      },
    },
    {
      id: 'membership-2',
      role: 'MEMBER' as const,
      createdAt: '2026-12-02T10:00:00.000Z',
      user: {
        id: 'member-1',
        username: 'alex',
        firstName: 'Alex',
        lastName: 'Member',
      },
    },
  ],
}

function renderWorkspacePage() {
  return render(
    <MemoryRouter initialEntries={[`/workspaces/${workspace.id}`]}>
      <Routes>
        <Route path="/workspaces/:id" element={<WorkspacePage />} />
        <Route path="/workspaces" element={<h1>Workspaces</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('WorkspacePage', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAuth).mockReturnValue({ user: { id: 'owner-1' } } as ReturnType<typeof useAuth>)
    vi.mocked(getWorkspace).mockResolvedValue({ workspace })
    vi.mocked(inviteWorkspaceMember).mockResolvedValue(undefined)
  })

  it('loads workspace details and lists its members', async () => {
    renderWorkspacePage()

    expect(await screen.findByTestId('workspace-page')).toBeInTheDocument()
    expect(screen.getByTestId('workspace-title')).toHaveTextContent('Design team')
    expect(screen.getByTestId('workspace-stats')).toBeInTheDocument()
    expect(screen.getByTestId('workspace-members')).toBeInTheDocument()
    expect(screen.getAllByTestId('workspace-member-row')).toHaveLength(2)
    expect(screen.getByText('@serj')).toBeInTheDocument()
    expect(screen.getByText('@alex')).toBeInTheDocument()
    expect(getWorkspace).toHaveBeenCalledWith(workspace.id)
  })

  it('opens the invite form and invites a teammate', async () => {
    const user = userEvent.setup()
    renderWorkspacePage()

    await user.click(await screen.findByTestId('workspace-invite-button'))
    const dialog = await screen.findByRole('dialog', { name: 'Invite a teammate' })
    const form = within(dialog).getByTestId('workspace-invite-form')

    await user.click(within(form).getByRole('button', { name: 'New account' }))
    await user.type(within(form).getByLabelText('First name'), ' New ')
    await user.type(within(form).getByLabelText('Last name'), ' Teammate ')
    await user.type(within(form).getByLabelText('Email'), 'NEW@EXAMPLE.COM')
    await user.type(within(form).getByLabelText('Username'), 'NewUser')
    await user.click(within(form).getByRole('button', { name: 'Send invitation' }))

    await waitFor(() => {
      expect(inviteWorkspaceMember).toHaveBeenCalledWith(workspace.id, {
        firstName: 'New',
        lastName: 'Teammate',
        email: 'new@example.com',
        username: 'newuser',
      })
    })
    await waitFor(() => expect(getWorkspace).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('invites an existing account using its email', async () => {
    const user = userEvent.setup()
    renderWorkspacePage()
    await user.click(await screen.findByTestId('workspace-invite-button'))
    const dialog = within(await screen.findByRole('dialog', { name: 'Invite a teammate' }))
    expect(dialog.getByRole('button', { name: 'Existing account' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(dialog.getByLabelText('Email'), 'ALEX@EXAMPLE.COM')
    await user.click(dialog.getByRole('button', { name: 'Send invitation' }))
    await waitFor(() => expect(inviteWorkspaceMember).toHaveBeenCalledWith(workspace.id, { email: 'alex@example.com' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('shows an error when the workspace cannot be loaded', async () => {
    vi.mocked(getWorkspace).mockRejectedValueOnce(new Error('Unable to load workspace'))

    renderWorkspacePage()

    expect(await screen.findByTestId('workspace-error')).toHaveTextContent(
      'Unable to load workspace',
    )
    expect(screen.getAllByRole('link', { name: 'Back to workspaces' })[0]).toHaveAttribute(
      'href',
      '/workspaces',
    )
  })

  it('does not show the invite action to a regular workspace member', async () => {
    vi.mocked(useAuth).mockReturnValue({ user: { id: 'member-1' } } as ReturnType<typeof useAuth>)

    renderWorkspacePage()

    await screen.findByTestId('workspace-title')
    expect(screen.queryByTestId('workspace-invite-button')).not.toBeInTheDocument()
  })
})
