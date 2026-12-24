import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { bug, frontend } from '../../test/task.fixtures.ts'
import { TaskLabels } from './task-labels.tsx'

describe('TaskLabels', () => {
  it('renders nothing without labels', () => {
    const { container } = render(<TaskLabels labels={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders every label with its color', () => {
    render(<TaskLabels labels={[bug, frontend]} />)
    expect(screen.getByText('Bug').style.getPropertyValue('--label-color')).toBe('#ff0000')
    expect(screen.getByText('Frontend').style.getPropertyValue('--label-color')).toBe('#0000ff')
  })
})
