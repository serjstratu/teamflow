import type {
    WorkspaceResponse,
    WorkspacesResponse,
} from '../types/workspace.types'

const API_URL = '/api/workspaces'

export async function getWorkspaces(): Promise<WorkspacesResponse> {
    const response = await fetch(API_URL, {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error(
            response.status === 401
                ? 'Your session has expired. Please sign in again.'
                : 'Unable to load workspaces. Please try again.',
        )
    }

    return response.json()
}

export async function getWorkspace(id: string): Promise<WorkspaceResponse> {
    const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
        credentials: 'include',
    })

    if (!response.ok) {
        throw new Error(
            response.status === 401
                ? 'Your session has expired. Please sign in again.'
                : response.status === 404
                    ? 'Workspace not found or you do not have access.'
                    : 'Unable to load workspace. Please try again.',
        )
    }

    return response.json()
}
