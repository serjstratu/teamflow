import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { TeamMember } from '../types/team.types.ts'
import { TeamList } from './TeamList'

const members: TeamMember[] = [
    {
        user: { id: '1', username: 'alex', firstName: 'Alex', lastName: 'Smith' },
        role: 'OWNER',
        workload: { total: 5, todo: 1, inProgress: 2, done: 2, current: 3 },
        tasks: [],
    },
    {
        user: { id: '2', username: 'sam', firstName: 'Sam', lastName: 'Lee' },
        role: 'ADMIN',
        workload: { total: 0, todo: 0, inProgress: 0, done: 0, current: 0 },
        tasks: [],
    },
    {
        user: { id: '3', username: 'jo', firstName: 'Jo', lastName: 'Brown' },
        role: 'MEMBER',
        workload: { total: 2, todo: 1, inProgress: 0, done: 1, current: 1 },
        tasks: [],
    },
]

describe('TeamList', () => {
    afterEach(cleanup)

    it('shows loading before other states', () => {
        render(<TeamList workspaceId="w1" team={members} isLoading error="Request failed" onRetry={vi.fn()} />)

        expect(screen.getByRole('status', { name: 'Loading team' })).toBeInTheDocument()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.queryByRole('table')).not.toBeInTheDocument()
    })

    it('shows the error and retries when requested', () => {
        const onRetry = vi.fn()
        render(<TeamList workspaceId="w1" team={[]} isLoading={false} error="Request failed" onRetry={onRetry} />)

        const alert = screen.getByRole('alert')
        expect(alert).toHaveTextContent('Request failed')
        fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
        expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('shows an empty state when there are no members', () => {
        render(<TeamList workspaceId="w1" team={[]} isLoading={false} error="" onRetry={vi.fn()} />)

        expect(screen.getByRole('heading', { name: 'No team members found' })).toBeInTheDocument()
        expect(screen.queryByRole('table')).not.toBeInTheDocument()
    })

    it('renders members, roles and workload in the table', () => {
        render(
            <MemoryRouter>
                <TeamList workspaceId="w1" team={members} isLoading={false} error="" onRetry={vi.fn()} />
            </MemoryRouter>,
        )

        expect(screen.getByRole('heading', { name: 'Workspace members' })).toBeInTheDocument()
        expect(screen.getByText('3 members')).toBeInTheDocument()
        const table = screen.getByRole('table')
        expect(within(table).getAllByRole('columnheader').map((header) => header.textContent))
            .toEqual(['Member', 'Role', 'Assigned tasks', 'Current workload'])

        for (const member of members) {
            const row = within(table).getByRole('row', {
                name: new RegExp(member.user.firstName + ' ' + member.user.lastName),
            })
            expect(within(row).getByText('@' + member.user.username)).toBeInTheDocument()
            expect(within(row).getByRole('link')).toHaveAttribute(
                'href', '/team/w1/members/' + member.user.id,
            )
            const cells = within(row).getAllByRole('cell')
            expect(cells[1]).toHaveTextContent(member.role)
            expect(cells[2]).toHaveTextContent(String(member.workload.total))
            expect(cells[3]).toHaveTextContent(String(member.workload.current))
        }
    })
})
