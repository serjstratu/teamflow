import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Circle } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'

import { makeTask } from '../../test/task.fixtures.ts'
import { TaskColumn } from './task-column.tsx'

describe('TaskColumn', () => {
  it('shows the count and tasks and forwards clicks', async () => {
    const onTaskClick = vi.fn()
    const second = makeTask({ id: 'task-2', title: 'Write notes' })
    render(
      <TaskColumn
        status="TODO"
        label="To do"
        icon={Circle}
        tasks={[makeTask(), second]}
        onTaskClick={onTaskClick}
      />,
    )
    const column = within(screen.getByRole('region', { name: 'To do' }))
    expect(column.getByText('2')).toBeInTheDocument()
    expect(column.queryByText('No tasks here')).not.toBeInTheDocument()
    await userEvent.click(column.getByRole('button', { name: /Write notes/ }))
    expect(onTaskClick).toHaveBeenCalledExactlyOnceWith(second)
  })

  it('shows the empty state', () => {
    render(<TaskColumn status="DONE" label="Done" icon={Circle} tasks={[]} onTaskClick={vi.fn()} />)
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getByText('No tasks here')).toBeInTheDocument()
  })
})
