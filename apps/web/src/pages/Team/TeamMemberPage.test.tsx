import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getWorkspaceTeamMember } from '@/features/team/services/team.service.ts'
import type { TeamMember } from '@/features/team/types/team.types.ts'
import { TeamMemberPage } from './TeamMemberPage'

vi.mock('../../features/team/services/team.service.ts', () => ({
    getWorkspaceTeamMember: vi.fn(),
}))

const member: TeamMember = {
    user: { id: 'u1', username: 'alex', firstName: 'Alex', lastName: 'Smith' },
    role: 'ADMIN',
    workload: { total: 1, todo: 1, inProgress: 0, done: 0, current: 1 },
    tasks: [{
        id: 't1', title: 'Review', status: 'TODO', priority: 'IMPORTANT',
        dueDate: null, createdAt: '2026-01-01', isMain: true,
        project: { id: 'p1', name: 'Project' },
    }],
}

function renderPage() {
    return render(
        <MemoryRouter initialEntries={['/team/w1/members/u1']}>
            <Routes>
                <Route path="/team/:workspaceId/members/:userId" element={<TeamMemberPage />} />
            </Routes>
        </MemoryRouter>,
    )
}

describe('TeamMemberPage', () => {
    beforeEach(() => { vi.mocked(getWorkspaceTeamMember).mockReset() })
    afterEach(cleanup)

    it('shows the loader while the member is loading', () => {
        vi.mocked(getWorkspaceTeamMember).mockReturnValue(new Promise(() => {}))
        renderPage()
        expect(screen.getByRole('status', { name: 'Loading team member' })).toBeInTheDocument()
    })

    it('loads the selected member and displays tasks', async () => {
        vi.mocked(getWorkspaceTeamMember).mockResolvedValue({ member })
        renderPage()

        expect(await screen.findByRole('heading', { name: 'Alex Smith' })).toBeInTheDocument()
        expect(screen.getByText('Review')).toBeInTheDocument()
        expect(screen.getByText('Main')).toBeInTheDocument()
        expect(getWorkspaceTeamMember).toHaveBeenCalledWith('w1', 'u1')
    })

    it('shows not found when the member does not exist', async () => {
        vi.mocked(getWorkspaceTeamMember).mockResolvedValue(null)
        renderPage()
        expect(await screen.findByText('Team member not found.')).toBeInTheDocument()
    })

    it('retries after a request fails', async () => {
        vi.mocked(getWorkspaceTeamMember)
            .mockRejectedValueOnce(new Error('Request failed'))
            .mockResolvedValueOnce({ member })
        renderPage()
        expect(await screen.findByText('Request failed')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
        expect(await screen.findByRole('heading', { name: 'Alex Smith' })).toBeInTheDocument()
        expect(getWorkspaceTeamMember).toHaveBeenCalledTimes(2)
    })
})
