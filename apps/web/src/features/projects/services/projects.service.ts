import type {
  CreateProjectInput,
  ProjectResponse,
  ProjectsResponse,
  UpdateProjectInput,
} from '../../../types'

const API_URL = '/api/workspaces'

async function parseError(response: Response, fallback: string): Promise<Error> {
  if (response.status === 401) {
    return new Error('Your session has expired. Please sign in again.')
  }
  if (response.status === 403) {
    return new Error('You do not have permission to manage projects in this workspace.')
  }

  const body = (await response.json().catch(() => null)) as {
    message?: string | string[]
  } | null
  const message = Array.isArray(body?.message) ? body.message.join(' ') : body?.message
  return new Error(message || fallback)
}

export async function getProjects(workspaceId: string): Promise<ProjectsResponse> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(workspaceId)}/projects`, {
    credentials: 'include',
  })

  if (!response.ok) {
    throw await parseError(response, 'Unable to load projects. Please try again.')
  }

  return response.json()
}

export async function createProject(
  workspaceId: string,
  input: CreateProjectInput,
): Promise<ProjectResponse> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(workspaceId)}/projects`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw await parseError(response, 'Unable to create project. Please try again.')
  }

  return response.json()
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  input: UpdateProjectInput,
): Promise<ProjectResponse> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(workspaceId)}/projects/${encodeURIComponent(projectId)}`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  )

  if (!response.ok) {
    throw await parseError(response, 'Unable to update project. Please try again.')
  }

  return response.json()
}
