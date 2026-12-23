import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createProject, getProjects, updateProject } from '@/features/projects/services/projects.service.ts'
import { getWorkspaces } from '@/features/workspaces/services/workspaces.service.ts'
import { ProjectsPage } from './ProjectsPage.tsx'

vi.mock('../../features/projects/services/projects.service.ts', () => ({
  createProject: vi.fn(),
  getProjects: vi.fn(),
  updateProject: vi.fn(),
}))

vi.mock('../../features/workspaces/services/workspaces.service.ts', () => ({
  getWorkspaces: vi.fn(),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const ownerWorkspace = {
  id: 'workspace-1',
  name: 'Design team',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ownerId: 'owner-1',
  members: [{ role: 'OWNER' as const }],
  _count: { members: 1, projects: 0 },
}

const project = {
  id: 'project-1',
  workspaceId: ownerWorkspace.id,
  name: 'Website refresh',
  description: 'Update the public site',
  visibility: 'RESTRICTED' as const,
  status: 'ACTIVE' as const,
  createdById: 'owner-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
}

describe('ProjectsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getWorkspaces).mockResolvedValue({ workspaces: [ownerWorkspace] })
    vi.mocked(getProjects).mockResolvedValue({ projects: [] })
    vi.mocked(createProject).mockResolvedValue({ project })
    vi.mocked(updateProject).mockResolvedValue({
      project: { ...project, status: 'COMPLETED' },
    })
  })

  it('shows the loader while projects are loading', async () => {
    vi.mocked(getProjects).mockReturnValue(new Promise(() => {}))
    render(<ProjectsPage />)

    expect(await screen.findByRole('status', { name: 'Loading projects' })).toBeInTheDocument()
    expect(screen.queryByText('No projects yet')).not.toBeInTheDocument()
  })

  it('loads and displays projects for the first workspace', async () => {
    vi.mocked(getProjects).mockResolvedValue({ projects: [project] })

    render(<ProjectsPage />)

    expect(await screen.findByRole('heading', { name: 'Website refresh' })).toBeInTheDocument()
    expect(screen.getByText('Restricted')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Change status for Website refresh' })).toHaveTextContent('Active')
    expect(getProjects).toHaveBeenCalledWith(ownerWorkspace.id)
  })

  it('creates a project with its chosen visibility', async () => {
    const user = userEvent.setup()
    render(<ProjectsPage />)

    await user.click(await screen.findByRole('button', { name: 'New project' }))
    const dialog = await screen.findByRole('dialog', { name: 'Create a project' })
    await user.type(within(dialog).getByLabelText('Project name'), 'Planning')
    await user.type(within(dialog).getByLabelText(/Description/), 'Quarterly planning work')
    await user.click(within(dialog).getByRole('combobox', { name: 'Visibility' }))
    await user.click(screen.getByRole('option', { name: /Restricted/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Create project' }))

    await waitFor(() => {
      expect(createProject).toHaveBeenCalledWith(ownerWorkspace.id, {
        name: 'Planning',
        description: 'Quarterly planning work',
        visibility: 'RESTRICTED',
      })
    })
  })

  it('lets workspace admins update a project status', async () => {
    const user = userEvent.setup()
    vi.mocked(getProjects).mockResolvedValue({ projects: [project] })
    render(<ProjectsPage />)

    await user.click(await screen.findByRole('combobox', { name: 'Change status for Website refresh' }))
    await user.click(screen.getByRole('option', { name: 'Completed' }))

    await waitFor(() => {
      expect(updateProject).toHaveBeenCalledWith(ownerWorkspace.id, project.id, {
        status: 'COMPLETED',
      })
    })
  })

})
