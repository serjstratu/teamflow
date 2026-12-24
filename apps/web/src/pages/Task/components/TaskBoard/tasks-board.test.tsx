import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { makeTask } from '../../test/task.fixtures.ts'
import { TasksBoard } from './tasks-board.tsx'

describe('TasksBoard', () => {
  it('places each task in the column of its status', async () => {
    const onTaskClick = vi.fn()
    const tasks = [
      makeTask({ id: '1', title: 'First', status: 'TODO' }),
      makeTask({ id: '2', title: 'Second', status: 'IN_PROGRESS' }),
      makeTask({ id: '3', title: 'Third', status: 'DONE' }),
    ]
    render(<TasksBoard tasks={tasks} onTaskClick={onTaskClick} />)

    for (const [column, title] of [
      ['To do', 'First'],
      ['In progress', 'Second'],
      ['Done', 'Third'],
    ]) {
      const cards = within(screen.getByRole('region', { name: column })).getAllByRole('button')
      expect(cards).toHaveLength(1)
      expect(cards[0]).toHaveTextContent(title)
    }
    await userEvent.click(screen.getByRole('button', { name: /Second/ }))
    expect(onTaskClick).toHaveBeenCalledExactlyOnceWith(tasks[1])
  })
})
