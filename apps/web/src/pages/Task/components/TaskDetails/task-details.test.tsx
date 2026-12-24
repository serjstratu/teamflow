import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { bug, makeTask, sam } from '../../test/task.fixtures.ts'
import { TaskDetails } from './task-details.tsx'

describe('TaskDetails', () => {
  it('shows task data and labels', () => {
    const task = makeTask({
      status: 'IN_PROGRESS',
      description: 'Ship it',
      dueDate: '2026-12-31T00:00:00.000Z',
      labels: [bug],
      assignees: [{ userId: sam.id, isMain: true, user: sam }],
    })
    render(<TaskDetails task={task} onClose={vi.fn()} onEdit={vi.fn()} />)

    expect(screen.getByRole('dialog', { name: 'Prepare release' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Labels' })).toBeInTheDocument()
    for (const text of ['Bug', 'In progress', 'Important', 'Dec 31, 2026', 'Ship it']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getByText('Sam Fox')).toHaveTextContent('Main')
  })

  it('shows placeholders for empty fields', () => {
    render(<TaskDetails task={makeTask()} onClose={vi.fn()} onEdit={vi.fn()} />)
    expect(screen.queryByRole('heading', { name: 'Labels' })).not.toBeInTheDocument()
    for (const text of ['No due date', 'No description added.', 'No assignees.']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })

  it('calls onEdit and onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onEdit = vi.fn()
    render(<TaskDetails task={makeTask()} onClose={onClose} onEdit={onEdit} />)
    await user.click(screen.getByRole('button', { name: 'Edit task' }))
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })
})
