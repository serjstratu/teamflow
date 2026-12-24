import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { anna, sam } from '../../test/task.fixtures.ts'
import { TaskAssignees } from './task-assignees.tsx'

describe('TaskAssignees', () => {
  it('renders nothing without assignees', () => {
    const { container } = render(<TaskAssignees assignees={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows names and initials and marks only the main assignee', () => {
    render(
      <TaskAssignees
        assignees={[
          { userId: anna.id, isMain: false, user: anna },
          { userId: sam.id, isMain: true, user: sam },
        ]}
      />,
    )
    expect(screen.getByText('AL')).toBeInTheDocument()
    expect(screen.getByText('Anna Lee')).not.toHaveTextContent('Main')
    expect(screen.getByText('Sam Fox')).toHaveTextContent('Main')
  })
})
