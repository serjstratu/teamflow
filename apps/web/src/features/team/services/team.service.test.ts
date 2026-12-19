import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getWorkspaceTeam, getWorkspaceTeamMember } from './team.service.ts'

describe('getWorkspaceTeam', () => {
    const workspaceId = 'workspace-123'

    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn())
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
    })

    it('should return workspace team', async () => {
        const response = {
            team: [],
        }

        vi.mocked(fetch).mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(response),
        } as unknown as Response)

        await expect(getWorkspaceTeam(workspaceId)).resolves.toEqual(response)

        expect(fetch).toHaveBeenCalledWith(
            `/api/workspaces/${workspaceId}/team`,
            { credentials: 'include' },
        )
    })

    it('should encode workspace ID in URL', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue({ team: [] }),
        } as unknown as Response)

        await getWorkspaceTeam('workspace/123')

        expect(fetch).toHaveBeenCalledWith(
            '/api/workspaces/workspace%2F123/team',
            { credentials: 'include' },
        )
    })

    it('should throw an error when session has expired', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: false,
            status: 401,
        } as Response)

        await expect(getWorkspaceTeam(workspaceId)).rejects.toThrow(
            'Your session has expired. Please sign in again.',
        )
    })

    it('should throw an error when user has no workspace access', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: false,
            status: 403,
        } as Response)

        await expect(getWorkspaceTeam(workspaceId)).rejects.toThrow(
            'You do not have access to this workspace.',
        )
    })

    it('should return server error message', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: false,
            status: 500,
            json: vi.fn().mockResolvedValue({
                message: 'Internal server error',
            }),
        } as unknown as Response)

        await expect(getWorkspaceTeam(workspaceId)).rejects.toThrow(
            'Internal server error',
        )
    })

    it('should join server validation messages', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: false,
            status: 400,
            json: vi.fn().mockResolvedValue({
                message: ['Workspace not found', 'Invalid workspace ID'],
            }),
        } as unknown as Response)

        await expect(getWorkspaceTeam(workspaceId)).rejects.toThrow(
            'Workspace not found Invalid workspace ID',
        )
    })

    it('should use fallback message when response body is invalid', async () => {
        vi.mocked(fetch).mockResolvedValue({
            ok: false,
            status: 500,
            json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
        } as unknown as Response)

        await expect(getWorkspaceTeam(workspaceId)).rejects.toThrow(
            'Unable to load team members. Please try again.',
        )
    })
})

describe('getWorkspaceTeamMember', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn())
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
    })

    it('requests only the selected member with encoded IDs', async () => {
        const body = { member: { user: { id: 'user-1' } } }
        vi.mocked(fetch).mockResolvedValue({
            ok: true,
            json: vi.fn().mockResolvedValue(body),
        } as unknown as Response)

        await expect(getWorkspaceTeamMember('workspace/1', 'user/1')).resolves.toEqual(body)
        expect(fetch).toHaveBeenCalledWith(
            '/api/workspaces/workspace%2F1/team/user%2F1',
            { credentials: 'include' },
        )
    })

    it('returns null when the member is not found', async () => {
        vi.mocked(fetch).mockResolvedValue({ ok: false, status: 404 } as Response)
        await expect(getWorkspaceTeamMember('w1', 'u1')).resolves.toBeNull()
    })

    it('propagates access errors', async () => {
        vi.mocked(fetch).mockResolvedValue({ ok: false, status: 403 } as Response)
        await expect(getWorkspaceTeamMember('w1', 'u1')).rejects.toThrow(
            'You do not have access to this workspace.',
        )
    })
})
