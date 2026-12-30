import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getTaskComments } from '@/features/tasks/services/task-comments.service.ts'

import { bug, makeTask, sam } from '../../test/task.fixtures.ts'
import { TaskDetails } from './task-details.tsx'

vi.mock('@/features/auth/hooks/useAuth.ts', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}))
vi.mock('@/features/tasks/services/task-comments.service.ts', () => ({
  getTaskComments: vi.fn(),
}))

const ids = { workspaceId: 'workspace-1', projectId: 'project-1' }

describe('TaskDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getTaskComments).mockResolvedValue([])
  })

  it('shows task data and labels', () => {
    const task = makeTask({
      status: 'IN_PROGRESS',
      description: 'Ship it',
      dueDate: '2026-12-31T00:00:00.000Z',
      labels: [bug],
      assignees: [{ userId: sam.id, isMain: true, user: sam }],
    })
    render(<TaskDetails {...ids} task={task} onClose={vi.fn()} onEdit={vi.fn()} />)

    expect(screen.getByRole('dialog', { name: 'Prepare release' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Labels' })).toBeInTheDocument()
    for (const text of ['Bug', 'In progress', 'Important', 'Dec 31, 2026', 'Ship it']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByText('Sam Fox')).toHaveTextContent('Main')
  })

  it('shows placeholders for empty fields', () => {
    render(<TaskDetails {...ids} task={makeTask()} onClose={vi.fn()} onEdit={vi.fn()} />)
    expect(screen.queryByRole('heading', { name: 'Labels' })).not.toBeInTheDocument()
    for (const text of ['No due date', 'No description added.', 'No assignees.']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })

  it('loads and shows the task comments', async () => {
    vi.mocked(getTaskComments).mockResolvedValue([
      {
        id: 'comment-1',
        taskId: 'task-1',
        userId: sam.id,
        content: 'Looks good',
        createdAt: '2026-12-02T10:00:00Z',
        updatedAt: '2026-12-02T10:00:00Z',
        user: sam,
      },
    ])
    render(<TaskDetails {...ids} task={makeTask()} onClose={vi.fn()} onEdit={vi.fn()} />)

    expect(await screen.findByText('Looks good')).toBeInTheDocument()
    expect(screen.getByText('Sam Fox')).toBeInTheDocument()
    expect(getTaskComments).toHaveBeenCalledWith('workspace-1', 'project-1', 'task-1')
  })

  it('shows an error when comments fail to load', async () => {
    vi.mocked(getTaskComments).mockRejectedValue(new Error('Comments are unavailable'))
    render(<TaskDetails {...ids} task={makeTask()} onClose={vi.fn()} onEdit={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Comments are unavailable')
  })

  it('calls onEdit and onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onEdit = vi.fn()
    render(<TaskDetails {...ids} task={makeTask()} onClose={onClose} onEdit={onEdit} />)
    await user.click(screen.getByRole('button', { name: 'Edit task' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })
})
