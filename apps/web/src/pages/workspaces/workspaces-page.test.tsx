import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getWorkspaces } from '@/features/workspaces/services/workspaces.service.ts'
import { WorkspacesPage } from './workspaces-page'

vi.mock('../../features/workspaces/services/workspaces.service', () => ({
  getWorkspaces: vi.fn(),
}))

const workspace = {
  id: 'workspace-1',
  name: 'Design team',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ownerId: 'owner-1',
  members: [{ role: 'OWNER' as const }],
  _count: { members: 1, projects: 0 },
}

function renderWorkspacesPage() {
  return render(
    <MemoryRouter>
      <WorkspacesPage />
    </MemoryRouter>,
  )
}

describe('WorkspacesPage', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [workspace] })
  })

  it('shows a loading state while workspaces are being fetched', () => {
    vi.mocked(getWorkspaces).mockReturnValue(new Promise(() => {}))

    renderWorkspacesPage()

    expect(screen.getByRole('status', { name: 'Loading your workspaces' })).toBeInTheDocument()
  })

  it('displays workspace cards and the correct workspace count', async () => {
    renderWorkspacesPage()

    expect(await screen.findByRole('heading', { name: 'Design team' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Design team/ })).toHaveAttribute(
      'href',
      `/workspaces/${workspace.id}`,
    )
    const overview = within(screen.getByRole('region', { name: 'Workspace overview' }))
    const availableCard = within(overview.getAllByRole('article')[0])
    expect(availableCard.getByText('Available to you')).toBeInTheDocument()
    expect(availableCard.getByText('1')).toBeInTheDocument()
    expect(availableCard.getByText('workspace')).toBeInTheDocument()
    expect(screen.getByText('Owner')).toBeInTheDocument()
    expect(getWorkspaces).toHaveBeenCalledOnce()
  })

  it('uses the plural label when multiple workspaces are available', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({
      workspaces: [workspace, { ...workspace, id: 'workspace-2', name: 'Product team' }],
    })

    renderWorkspacesPage()

    expect(await screen.findByRole('heading', { name: 'Product team' })).toBeInTheDocument()
    const overview = within(screen.getByRole('region', { name: 'Workspace overview' }))
    const availableCard = within(overview.getAllByRole('article')[0])
    expect(availableCard.getByText('2')).toBeInTheDocument()
    expect(availableCard.getByText('workspaces')).toBeInTheDocument()
  })

  it('shows the empty state when the user has no workspaces', async () => {
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [] })

    renderWorkspacesPage()

    expect(await screen.findByRole('heading', { name: 'No workspaces yet' })).toBeInTheDocument()
    expect(screen.getByText('Workspaces you create or join will appear here.')).toBeInTheDocument()
  })

  it('shows an error and retries loading workspaces', async () => {
    const user = userEvent.setup()
    vi.mocked(getWorkspaces)
      .mockRejectedValueOnce(new Error('Unable to load workspaces'))
      .mockResolvedValueOnce({ workspaces: [workspace] })

    renderWorkspacesPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load workspaces')
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Design team' })).toBeInTheDocument()
    expect(getWorkspaces).toHaveBeenCalledTimes(2)
  })
})
