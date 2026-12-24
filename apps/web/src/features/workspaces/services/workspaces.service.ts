import type { WorkspaceResponse, WorkspacesResponse } from '../types/workspace.types'
import type { WorkspaceLabel } from '../types/workspace-label.types'

const API_URL = '/api/workspaces'

export type WorkspaceInviteInput = { email: string } | {
  username: string
  email: string
  firstName: string
  lastName: string
}

export interface CreateWorkspaceLabelInput {
  name: string
  color: string
  category: WorkspaceLabel['category']
}

export type UpdateWorkspaceLabelInput = Partial<CreateWorkspaceLabelInput>

export async function createWorkspace(name: string): Promise<WorkspaceResponse> {
  const response = await fetch(API_URL, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Please sign in again.')
    }
    const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null
    const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message
    throw new Error(message || 'Unable to create workspace. Please try again.')
  }

  return response.json()
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  input: WorkspaceInviteInput,
): Promise<void> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(workspaceId)}/invitations`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (response.ok) return

  if (response.status === 401) {
    throw new Error('Your session has expired. Sign in again, then retry the invitation.')
  }
  if (response.status === 403) {
    throw new Error('Only workspace owners and admins can invite members.')
  }

  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null
  const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message
  throw new Error(message || 'Unable to invite this user. Please try again.')
}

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

export async function deleteWorkspace(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  })

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null
    const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message
    throw new Error(message || 'Unable to delete workspace. Please try again.')
  }
}

export async function getWorkspaceLabels(
    workspaceId: string,
): Promise<WorkspaceLabel[]> {
  const response = await fetch(
      `${API_URL}/${encodeURIComponent(workspaceId)}/labels`,
      { credentials: 'include' },
  )

  if (!response.ok) {
    throw new Error(
        response.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Unable to load workspace labels. Please try again.',
    )
  }

  const data: { labels: WorkspaceLabel[] } = await response.json()

  return data.labels
}
export async function createWorkspaceLabel(
    workspaceId: string,
    input: CreateWorkspaceLabelInput,
): Promise<{ label: WorkspaceLabel }> {
  const response = await fetch(
      `${API_URL}/${encodeURIComponent(workspaceId)}/labels`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
  )

  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: string | string[]
    } | null
    const message = Array.isArray(body?.message)
        ? body.message.join(' ')
        : body?.message

    throw new Error(message || 'Unable to create label.')
  }

  return response.json()
}

export async function updateWorkspaceLabel(
    workspaceId: string,
    labelId: string,
    input: UpdateWorkspaceLabelInput,
): Promise<{ label: WorkspaceLabel }> {
  const response = await fetch(
      `${API_URL}/${encodeURIComponent(workspaceId)}/labels/${encodeURIComponent(labelId)}`,
      {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
  )

  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: string | string[]
    } | null
    const message = Array.isArray(body?.message)
        ? body.message.join(' ')
        : body?.message

    throw new Error(message || 'Unable to update label.')
  }

  return response.json()
}

export async function deleteWorkspaceLabel(
    workspaceId: string,
    labelId: string,
): Promise<void> {
  const response = await fetch(
      `${API_URL}/${encodeURIComponent(workspaceId)}/labels/${encodeURIComponent(labelId)}`,
      {
        method: 'DELETE',
        credentials: 'include',
      },
  )

  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: string | string[]
    } | null
    const message = Array.isArray(body?.message)
        ? body.message.join(' ')
        : body?.message

    throw new Error(message || 'Unable to delete label.')
  }
}
