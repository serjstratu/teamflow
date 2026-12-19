import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getWorkspaces } from '../../features/workspaces/services/workspaces.service.ts'
import { getWorkspaceTeam } from '../../features/team/services/team.service.ts'
import type { WorkspaceListItem } from '../../features/workspaces/types/workspace.types.ts'
import type { TeamMember } from '../../features/team/types/team.types.ts'
import { TeamPage } from './TeamPage'

vi.mock('../../features/workspaces/services/workspaces.service.ts', () => ({
  getWorkspaces: vi.fn(),
}))
vi.mock('../../features/team/services/team.service.ts', () => ({
  getWorkspaceTeam: vi.fn(),
}))

const workspace = (id: string, name: string): WorkspaceListItem => ({
  id, name,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
  ownerId: 'owner-1',
  members: [{ role: 'OWNER' }],
  _count: { members: 1, projects: 0 },
})

const member: TeamMember = {
  user: { id: 'user-1', username: 'alex', firstName: 'Alex', lastName: 'Smith' },
  role: 'OWNER',
  workload: { total: 3, todo: 1, inProgress: 1, done: 1, current: 2 },
  tasks: [],
}

function renderPage() {
  return render(<MemoryRouter><TeamPage /></MemoryRouter>)
}

describe('TeamPage', () => {
  beforeEach(() => {
    vi.mocked(getWorkspaces).mockReset()
    vi.mocked(getWorkspaceTeam).mockReset()
  })

  afterEach(cleanup)

  it('loads the first workspace and displays members and workload', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [workspace('w1', 'Acme')] })
    vi.mocked(getWorkspaceTeam).mockResolvedValue({ team: [member] })
    renderPage()

    expect(screen.getByRole('heading', { name: 'Team' })).toBeInTheDocument()
    const row = await screen.findByRole('row', { name: /Alex Smith/ })
    expect(row).toHaveTextContent('@alex')
    expect(row).toHaveTextContent('OWNER')
    expect(row).toHaveTextContent('3')
    expect(row).toHaveTextContent('2')
    expect(getWorkspaceTeam).toHaveBeenCalledWith('w1')
  })

  it('shows an empty state when there are no workspaces', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [] })
    renderPage()

    expect(await screen.findByText('Create or join a workspace first')).toBeInTheDocument()
    expect(getWorkspaceTeam).not.toHaveBeenCalled()
    expect(screen.getByRole('combobox', { name: 'Select workspace' })).toBeDisabled()
  })

  it('retries loading workspaces after an error', async () => {
    vi.mocked(getWorkspaces)
      .mockRejectedValueOnce(new Error('Workspace unavailable'))
      .mockResolvedValueOnce({ workspaces: [workspace('w1', 'Acme')] })
    vi.mocked(getWorkspaceTeam).mockResolvedValue({ team: [member] })
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Workspace unavailable')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Alex Smith')).toBeInTheDocument()
    expect(getWorkspaces).toHaveBeenCalledTimes(2)
  })

  it('retries loading the team after an error', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [workspace('w1', 'Acme')] })
    vi.mocked(getWorkspaceTeam)
      .mockRejectedValueOnce(new Error('Team unavailable'))
      .mockResolvedValueOnce({ team: [member] })
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Team unavailable')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Alex Smith')).toBeInTheDocument()
    expect(getWorkspaceTeam).toHaveBeenCalledTimes(2)
  })

  it('loads the selected workspace team', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({
      workspaces: [workspace('w1', 'Acme'), workspace('w2', 'Beta')],
    })
    vi.mocked(getWorkspaceTeam)
      .mockResolvedValueOnce({ team: [member] })
      .mockResolvedValueOnce({ team: [] })
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText('Alex Smith')).toBeInTheDocument()
    await user.click(screen.getByRole('combobox', { name: 'Select workspace' }))
    await user.click(await screen.findByRole('option', { name: 'Beta' }))
    await waitFor(() => expect(getWorkspaceTeam).toHaveBeenLastCalledWith('w2'))
    expect(await screen.findByText('No team members found')).toBeInTheDocument()
    expect(screen.queryByText('Alex Smith')).not.toBeInTheDocument()
  })
})
