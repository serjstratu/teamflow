import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { workspace } from '../../test/workspace.fixtures.ts'
import { WorkspaceStats } from './workspace-stats.tsx'

describe('WorkspaceStats', () => {
  it('shows the owner, member count, creation date and role', () => {
    render(<WorkspaceStats workspace={workspace} role="OWNER" />)
    for (const [label, value] of [
      ['Owner', 'Serj Owner'],
      ['Members', '2'],
      ['Created', 'December 1, 2026'],
      ['Your role', 'OWNER'],
    ]) {
      expect(screen.getByText(label).nextElementSibling).toHaveTextContent(value)
    }
  })

  it('shows an unknown role when the user is not a member', () => {
    render(<WorkspaceStats workspace={workspace} />)
    expect(screen.getByText('Unknown')).toBeInTheDocument()
  })
})
