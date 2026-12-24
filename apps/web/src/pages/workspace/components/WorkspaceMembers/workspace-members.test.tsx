import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { workspace } from '../../test/workspace.fixtures.ts'
import { WorkspaceMembers } from './workspace-members.tsx'

describe('WorkspaceMembers', () => {
  it('lists every member with their username and role', () => {
    render(<WorkspaceMembers members={workspace.members} />)
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[1]).getByText('AM')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Alex Member')).toBeInTheDocument()
    expect(within(rows[1]).getByText('@alex')).toBeInTheDocument()
    expect(within(rows[1]).getByText('MEMBER')).toBeInTheDocument()
  })

  it('shows the empty state', () => {
    render(<WorkspaceMembers members={[]} />)
    expect(screen.getByText('No members to display.')).toBeInTheDocument()
  })
})
