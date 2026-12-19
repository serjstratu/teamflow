import type { CreateTaskInput, Task, TaskPerson, UpdateTaskInput } from '../types/task.types'

function taskUrl(workspaceId: string, projectId: string, taskId?: string) {
  const base = `/api/workspaces/${encodeURIComponent(workspaceId)}/projects/${encodeURIComponent(projectId)}/tasks`
  return taskId ? `${base}/${encodeURIComponent(taskId)}` : base
}

async function request<T>(url: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch(url, {
    method,
    credentials: 'include',
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string | string[] } | null
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message
    throw new Error(response.status === 401 ? 'Your session has expired. Please sign in again.' : message || 'Unable to complete the task request.')
  }
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The task API returned an unexpected response. Please try again.')
  }
  return response.json() as Promise<T>
}

export const getTasks = (workspaceId: string, projectId: string) =>
  request<Task[]>(taskUrl(workspaceId, projectId))

export const getAssignableMembers = (workspaceId: string, projectId: string) =>
  request<{ assignees: TaskPerson[] }>(`${taskUrl(workspaceId, projectId)}/assignees`)

export const createTask = (workspaceId: string, projectId: string, input: CreateTaskInput) =>
  request<Task>(taskUrl(workspaceId, projectId), 'POST', input)

export const updateTask = (workspaceId: string, projectId: string, taskId: string, input: UpdateTaskInput) =>
  request<Task>(taskUrl(workspaceId, projectId, taskId), 'PATCH', input)

export const deleteTask = (workspaceId: string, projectId: string, taskId: string) =>
  request<Task>(taskUrl(workspaceId, projectId, taskId), 'DELETE')
