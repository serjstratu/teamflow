import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import styles from '../../tasks-page.module.css'
import { anna, bug, makeTask, sam } from '../../test/task.fixtures.ts'
import { TaskCard } from './task-card.tsx'

describe('TaskCard', () => {
  it('shows task data, labels and the main assignee', () => {
    const task = makeTask({
      description: 'Ship it',
      dueDate: '2020-01-02T00:00:00.000Z',
      labels: [bug],
      assignees: [
        { userId: anna.id, isMain: false, user: anna },
        { userId: sam.id, isMain: true, user: sam },
      ],
    })
    render(<TaskCard task={task} onClick={vi.fn()} />)

    expect(screen.getByText('Prepare release')).toBeInTheDocument()
    expect(screen.getByText('Important')).toBeInTheDocument()
    expect(screen.getByText('Ship it')).toBeInTheDocument()
    expect(screen.getByText('Bug')).toBeInTheDocument()
    expect(screen.getByText('Due Jan 2, 2020')).toHaveClass(styles.overdue)
    expect(screen.getByText('Anna Lee')).not.toHaveTextContent('Main')
    expect(screen.getByText('Sam Fox')).toHaveTextContent('Main')
  })

  it('hides empty optional fields', () => {
    render(<TaskCard task={makeTask()} onClick={vi.fn()} />)
    expect(screen.queryByText(/^Due/)).not.toBeInTheDocument()
    expect(screen.queryByText('Main')).not.toBeInTheDocument()
  })

  it('passes the task to onClick', async () => {
    const onClick = vi.fn()
    const task = makeTask()
    render(<TaskCard task={task} onClick={onClick} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledExactlyOnceWith(task)
  })
})
