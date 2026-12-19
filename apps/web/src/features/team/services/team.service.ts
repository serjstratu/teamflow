import type { TeamMemberResponse, TeamResponse } from '../types/team.types.ts'

const API_URL = '/api/workspaces'

async function parseError(response: Response, fallback: string): Promise<Error> {
    if (response.status === 401) {
        return new Error('Your session has expired. Please sign in again.')
    }

    if (response.status === 403) {
        return new Error('You do not have access to this workspace.')
    }

    const body = (await response.json().catch(() => null)) as {
        message?: string | string[]
    } | null

    const message = Array.isArray(body?.message)
        ? body.message.join(' ')
        : body?.message

    return new Error(message || fallback)
}

export async function getWorkspaceTeam(
    workspaceId: string,
): Promise<TeamResponse> {
    const response = await fetch(
        `${API_URL}/${encodeURIComponent(workspaceId)}/team`,
        {
            credentials: 'include',
        },
    )

    if (!response.ok) {
        throw await parseError(
            response,
            'Unable to load team members. Please try again.',
        )
    }

    return response.json()
}

export async function getWorkspaceTeamMember(
    workspaceId: string,
    userId: string,
): Promise<TeamMemberResponse | null> {
    const response = await fetch(
        `${API_URL}/${encodeURIComponent(workspaceId)}/team/${encodeURIComponent(userId)}`,
        { credentials: 'include' },
    )

    if (response.status === 404) return null

    if (!response.ok) {
        throw await parseError(response, 'Unable to load team member. Please try again.')
    }

    return response.json()
}
