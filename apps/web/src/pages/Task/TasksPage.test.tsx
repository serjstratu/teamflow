import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getProjects } from '@/features/projects/services/projects.service.ts'
import { getTaskComments } from '@/features/tasks/services/task-comments.service.ts'
import {
  createTask,
  getAssignableMembers,
  getTasks,
  updateTask,
} from '@/features/tasks/services/tasks.service.ts'
import {
  getWorkspaceLabels,
  getWorkspaces,
} from '@/features/workspaces/services/workspaces.service.ts'

import { TasksPage } from './TasksPage.tsx'
import { bug, feature, frontend } from './test/task.fixtures.ts'

vi.mock('@/features/projects/services/projects.service.ts', () => ({ getProjects: vi.fn() }))
vi.mock('@/features/workspaces/services/workspaces.service.ts', () => ({
  getWorkspaces: vi.fn(),
  getWorkspaceLabels: vi.fn(),
}))
vi.mock('@/features/tasks/services/tasks.service.ts', () => ({
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  getTasks: vi.fn(),
  getAssignableMembers: vi.fn(),
}))
vi.mock('@/features/tasks/services/task-comments.service.ts', () => ({
  getTaskComments: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))

const people = [
  { id: 'user-1', username: 'anna', firstName: 'Anna', lastName: 'Lee' },
  { id: 'user-2', username: 'sam', firstName: 'Sam', lastName: 'Fox' },
]
const task = {
  id: 'task-1',
  projectId: 'project-1',
  title: 'Prepare release',
  description: null,
  status: 'TODO' as const,
  priority: 'IMPORTANT' as const,
  createdById: 'user-1',
  dueDate: '2026-12-31T00:00:00.000Z',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  assignees: [{ userId: 'user-2', isMain: true, user: people[1] }],
  labels: [bug, frontend],
}

describe('TasksPage assignments', () => {
  afterEach(cleanup)
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getWorkspaces).mockResolvedValue({
      workspaces: [
        {
          id: 'workspace-1',
          name: 'Team',
          ownerId: 'user-1',
          createdAt: '',
          updatedAt: '',
          members: [{ role: 'OWNER' }],
          _count: { members: 2, projects: 1 },
        },
      ],
    })
    vi.mocked(getProjects).mockResolvedValue({
      projects: [
        {
          id: 'project-1',
          workspaceId: 'workspace-1',
          name: 'Project',
          description: null,
          visibility: 'WORKSPACE',
          status: 'ACTIVE',
          createdById: 'user-1',
          createdAt: '',
          updatedAt: '',
        },
      ],
    })
    vi.mocked(getTasks).mockResolvedValue([task])
    vi.mocked(getTaskComments).mockResolvedValue([])
    vi.mocked(getAssignableMembers).mockResolvedValue({ assignees: people })
    vi.mocked(getWorkspaceLabels).mockResolvedValue([bug, feature, frontend])
    vi.mocked(createTask).mockResolvedValue(task)
    vi.mocked(updateTask).mockResolvedValue(task)
  })

  it('shows the workspace loader while workspaces are loading', () => {
    vi.mocked(getWorkspaces).mockReturnValue(new Promise(() => {}))
    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('status', { name: 'Loading workspaces' })).toBeInTheDocument()
  })

  it('shows the task loader while tasks are loading', async () => {
    vi.mocked(getTasks).mockReturnValue(new Promise(() => {}))
    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('status', { name: 'Loading tasks' })).toBeInTheDocument()
  })

  it('shows the main assignee on the card and submits multiple selected members', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Sam Fox')).toBeInTheDocument()
    expect(screen.getByText('Main')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'New task' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Create a task' }))
    await user.type(dialog.getByLabelText('Title'), 'Write notes')
    await user.click(await dialog.findByRole('checkbox', { name: 'Anna Lee' }))
    await user.click(dialog.getByRole('checkbox', { name: 'Sam Fox' }))
    await user.click(await dialog.findByRole('checkbox', { name: 'Frontend' }))
    await user.click(dialog.getByRole('combobox', { name: 'Main assignee' }))
    await user.click(screen.getByRole('option', { name: 'Sam Fox' }))
    await user.click(dialog.getByRole('button', { name: 'Create task' }))
    await waitFor(() =>
      expect(createTask).toHaveBeenCalledWith('workspace-1', 'project-1', {
        title: 'Write notes',
        priority: 'NOT_URGENT',
        assignees: ['user-1', 'user-2'],
        mainAssigneeId: 'user-2',
        labelIds: ['label-frontend'],
      }),
    )
  })

  it('opens task details and edits the task and due date', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: /Prepare release/ }))
    const details = within(await screen.findByRole('dialog', { name: 'Prepare release' }))
    expect(details.getByText('Dec 31, 2026')).toBeInTheDocument()
    expect(details.getByText('Bug')).toBeInTheDocument()
    expect(await details.findByText('No comments yet.')).toBeInTheDocument()
    expect(getTaskComments).toHaveBeenCalledWith('workspace-1', 'project-1', 'task-1')
    await user.click(details.getByRole('button', { name: 'Edit task' }))
    const edit = within(await screen.findByRole('dialog', { name: 'Edit task' }))
    await user.click(await edit.findByRole('checkbox', { name: 'Feature' }))
    await user.clear(edit.getByLabelText('Title'))
    await user.type(edit.getByLabelText('Title'), 'Updated release')
    await user.clear(edit.getByLabelText('Due date'))
    await user.type(edit.getByLabelText('Due date'), '2027-01-15')
    await user.click(edit.getByRole('combobox', { name: 'Status' }))
    await user.click(screen.getByRole('option', { name: 'In progress' }))
    await user.click(edit.getByRole('combobox', { name: 'Priority' }))
    await user.click(screen.getByRole('option', { name: 'Urgent' }))
    await user.click(edit.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(updateTask).toHaveBeenCalledWith('workspace-1', 'project-1', 'task-1', {
        title: 'Updated release',
        description: null,
        priority: 'URGENT',
        status: 'IN_PROGRESS',
        assignees: ['user-2'],
        mainAssigneeId: 'user-2',
        labelIds: ['label-feature', 'label-frontend'],
        dueDate: '2027-01-15',
      }),
    )
  })

  it('filters the board by search and priority', async () => {
    vi.mocked(getTasks).mockResolvedValue([
      task,
      { ...task, id: 'task-2', title: 'Fix login', priority: 'URGENT' },
    ])
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <TasksPage />
      </MemoryRouter>,
    )
    expect(await screen.findByText('Fix login')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Search tasks'), 'release')
    expect(screen.queryByText('Fix login')).not.toBeInTheDocument()
    await user.clear(screen.getByLabelText('Search tasks'))
    await user.click(screen.getByRole('combobox', { name: 'Filter by priority' }))
    await user.click(screen.getByRole('option', { name: 'Urgent' }))
    expect(screen.getByText('Fix login')).toBeInTheDocument()
    expect(screen.queryByText('Prepare release')).not.toBeInTheDocument()
  })
})
