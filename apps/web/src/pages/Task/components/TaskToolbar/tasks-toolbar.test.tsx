import type { ComponentProps } from 'react'

import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { TasksToolbar } from './tasks-toolbar.tsx'

type Props = ComponentProps<typeof TasksToolbar>

function makeWorkspace(id: string, name: string): Props['workspaces'][number] {
  return {
    id,
    name,
    ownerId: 'user-1',
    createdAt: '',
    updatedAt: '',
    members: [{ role: 'OWNER' }],
    _count: { members: 1, projects: 2 },
  }
}

function makeProject(id: string, name: string): Props['projects'][number] {
  return {
    id,
    name,
    workspaceId: 'w1',
    description: null,
    visibility: 'WORKSPACE',
    status: 'ACTIVE',
    createdById: 'user-1',
    createdAt: '',
    updatedAt: '',
  }
}

function setup(overrides: Partial<Props> = {}) {
  const props: Props = {
    workspaces: [makeWorkspace('w1', 'Team'), makeWorkspace('w2', 'Studio')],
    workspaceLoading: false,
    projects: [makeProject('p1', 'Website'), makeProject('p2', 'Mobile')],
    workspaceId: 'w1',
    projectId: 'p1',
    projectWorkspaceId: 'w1',
    search: '',
    priorityFilter: 'ALL',
    onWorkspaceChange: vi.fn(),
    onProjectChange: vi.fn(),
    onSearchChange: vi.fn(),
    onPriorityChange: vi.fn(),
    ...overrides,
  }
  render(<TasksToolbar {...props} />)
  return props
}

describe('TasksToolbar', () => {
  it('reports workspace, project, priority and search changes', async () => {
    const user = userEvent.setup()
    const props = setup()

    await user.click(screen.getByRole('combobox', { name: 'Workspace' }))
    await user.click(screen.getByRole('option', { name: 'Studio' }))
    expect(props.onWorkspaceChange).toHaveBeenCalledWith('w2')

    await user.click(screen.getByRole('combobox', { name: 'Project' }))
    await user.click(screen.getByRole('option', { name: 'Mobile' }))
    expect(props.onProjectChange).toHaveBeenCalledWith('p2')

    await user.click(screen.getByRole('combobox', { name: 'Filter by priority' }))
    await user.click(screen.getByRole('option', { name: 'Urgent' }))
    expect(props.onPriorityChange).toHaveBeenCalledWith('URGENT')

    fireEvent.change(screen.getByLabelText('Search tasks'), { target: { value: 'release' } })
    expect(props.onSearchChange).toHaveBeenCalledWith('release')
  })

  it('disables the workspace select while workspaces are loading', () => {
    setup({ workspaceLoading: true })
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeDisabled()
  })

  it('disables the selects when there is nothing to choose', () => {
    setup({ workspaces: [], projects: [], workspaceId: '', projectId: '', projectWorkspaceId: '' })
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Project' })).toBeDisabled()
  })

  it('does not show projects of the previous workspace', () => {
    setup({ workspaceId: 'w2' })
    expect(screen.getByRole('combobox', { name: 'Project' })).toHaveTextContent('Select project')
  })
})
