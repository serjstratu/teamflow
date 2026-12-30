import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  createTaskComment,
  deleteTaskComment,
  getTaskComments,
  updateTaskComment,
} from '@/features/tasks/services/task-comments.service.ts'
import type { TaskComment } from '@/features/tasks/types/task-comment.types.ts'

import { anna, sam } from '../../test/task.fixtures.ts'
import { TaskComments } from './task-comments.tsx'

// The signed-in user is Anna.
vi.mock('@/features/auth/hooks/useAuth.ts', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}))
vi.mock('@/features/tasks/services/task-comments.service.ts', () => ({
  createTaskComment: vi.fn(),
  deleteTaskComment: vi.fn(),
  getTaskComments: vi.fn(),
  updateTaskComment: vi.fn(),
}))

const existing: TaskComment = {
  id: 'comment-1',
  taskId: 'task-1',
  userId: sam.id,
  content: 'Looks good',
  createdAt: '2026-12-02T10:00:00Z',
  updatedAt: '2026-12-02T10:00:00Z',
  user: sam,
}
const created: TaskComment = {
  ...existing,
  id: 'comment-2',
  userId: anna.id,
  content: 'Ship it',
  user: anna,
}

function renderComments() {
  render(<TaskComments workspaceId="workspace-1" projectId="project-1" taskId="task-1" />)
}

describe('TaskComments', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(getTaskComments).mockResolvedValue([existing])
  })

  it('sends a trimmed comment, adds it to the list and clears the field', async () => {
    vi.mocked(createTaskComment).mockResolvedValue(created)
    const user = userEvent.setup()
    renderComments()
    await screen.findByText('Looks good')

    await user.type(screen.getByLabelText('Comment'), '  Ship it  ')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Ship it')).toBeInTheDocument()
    expect(screen.getByText('Looks good')).toBeInTheDocument()
    expect(screen.getByLabelText('Comment')).toHaveValue('')
    expect(createTaskComment).toHaveBeenCalledExactlyOnceWith(
      'workspace-1',
      'project-1',
      'task-1',
      { content: 'Ship it' },
    )
  })

  it('keeps the list and the text when sending fails, and clears the error on retry', async () => {
    vi.mocked(createTaskComment)
      .mockRejectedValueOnce(new Error('Unable to send'))
      .mockResolvedValueOnce(created)
    const user = userEvent.setup()
    renderComments()
    await screen.findByText('Looks good')

    await user.type(screen.getByLabelText('Comment'), 'Ship it')
    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to send')
    expect(screen.getByText('Looks good')).toBeInTheDocument()
    expect(screen.getByLabelText('Comment')).toHaveValue('Ship it')

    await user.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Ship it', { selector: 'article p' })).toBeInTheDocument()
    expect(screen.getByLabelText('Comment')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not allow sending a blank comment', async () => {
    const user = userEvent.setup()
    renderComments()
    await screen.findByText('Looks good')

    await user.type(screen.getByLabelText('Comment'), '   ')
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  describe('editing and deleting', () => {
    beforeEach(() => {
      vi.mocked(getTaskComments).mockResolvedValue([existing, created])
    })

    async function ownComment() {
      const article = (await screen.findByText('Ship it')).closest('article')
      return within(article as HTMLElement)
    }

    it('shows the actions only on the comments of the signed-in user', async () => {
      renderComments()
      const own = await ownComment()

      expect(own.getByRole('button', { name: 'Edit comment' })).toBeInTheDocument()
      expect(own.getByRole('button', { name: 'Delete comment' })).toBeInTheDocument()
      const other = within(screen.getByText('Looks good').closest('article') as HTMLElement)
      expect(other.queryByRole('button')).not.toBeInTheDocument()
    })

    it('updates a comment', async () => {
      vi.mocked(updateTaskComment).mockResolvedValue({ ...created, content: 'Ship it now' })
      const user = userEvent.setup()
      renderComments()
      const own = await ownComment()

      await user.click(own.getByRole('button', { name: 'Edit comment' }))
      const field = own.getByRole('textbox', { name: 'Edit comment' })
      expect(field).toHaveValue('Ship it')
      await user.type(field, ' now ')
      await user.click(own.getByRole('button', { name: 'Save' }))

      expect(await screen.findByText('Ship it now', { selector: 'p' })).toBeInTheDocument()
      expect(own.queryByRole('textbox')).not.toBeInTheDocument()
      expect(screen.getByText('Looks good')).toBeInTheDocument()
      expect(updateTaskComment).toHaveBeenCalledExactlyOnceWith(
        'workspace-1',
        'project-1',
        'task-1',
        'comment-2',
        { content: 'Ship it now' },
      )
    })

    it('discards the changes on cancel', async () => {
      const user = userEvent.setup()
      renderComments()
      const own = await ownComment()

      await user.click(own.getByRole('button', { name: 'Edit comment' }))
      await user.type(own.getByRole('textbox'), ' now')
      await user.click(own.getByRole('button', { name: 'Cancel' }))

      expect(own.getByText('Ship it')).toBeInTheDocument()
      expect(updateTaskComment).not.toHaveBeenCalled()
    })

    it('keeps the edited text when saving fails', async () => {
      vi.mocked(updateTaskComment).mockRejectedValue(new Error('Unable to save'))
      const user = userEvent.setup()
      renderComments()
      const own = await ownComment()

      await user.click(own.getByRole('button', { name: 'Edit comment' }))
      await user.type(own.getByRole('textbox'), ' now')
      await user.click(own.getByRole('button', { name: 'Save' }))

      expect(await own.findByRole('alert')).toHaveTextContent('Unable to save')
      expect(own.getByRole('textbox')).toHaveValue('Ship it now')
    })

    it('deletes a comment only after confirmation', async () => {
      vi.mocked(deleteTaskComment).mockResolvedValue()
      const user = userEvent.setup()
      renderComments()
      const own = await ownComment()

      await user.click(own.getByRole('button', { name: 'Delete comment' }))
      expect(deleteTaskComment).not.toHaveBeenCalled()
      await user.click(own.getByRole('button', { name: 'Confirm delete' }))

      await waitFor(() => expect(screen.queryByText('Ship it')).not.toBeInTheDocument())
      expect(screen.getByText('Looks good')).toBeInTheDocument()
      expect(deleteTaskComment).toHaveBeenCalledExactlyOnceWith(
        'workspace-1',
        'project-1',
        'task-1',
        'comment-2',
      )
    })

    it('keeps the comment when deleting fails', async () => {
      vi.mocked(deleteTaskComment).mockRejectedValue(new Error('Unable to delete'))
      const user = userEvent.setup()
      renderComments()
      const own = await ownComment()

      await user.click(own.getByRole('button', { name: 'Delete comment' }))
      await user.click(own.getByRole('button', { name: 'Confirm delete' }))

      expect(await own.findByRole('alert')).toHaveTextContent('Unable to delete')
      expect(own.getByText('Ship it')).toBeInTheDocument()
    })
  })
})
