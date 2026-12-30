import type {
    CreateTaskCommentInput,
    TaskComment,
    UpdateTaskCommentInput,
} from '../types/task-comment.types'

function commentsUrl(workspaceId: string, projectId: string, taskId: string) {
    return `/api/workspaces/${encodeURIComponent(workspaceId)}/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/comments`
}

async function request<T>(
    url: string,
    method = 'GET',
    body?: object,
): Promise<T> {
    const response = await fetch(url, {
        method,
        credentials: 'include',
        ...(body
            ? {
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            }
            : {}),
    })

    if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
            message?: string | string[]
        } | null

        const message = Array.isArray(data?.message)
            ? data.message.join(' ')
            : data?.message

        throw new Error(
            response.status === 401
                ? 'Your session has expired. Please sign in again.'
                : message || 'Unable to complete the comment request.',
        )
    }

    if (response.status === 204) {
        return undefined as T
    }

    if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('The comment API returned an unexpected response. Please try again.')
    }

    return response.json() as Promise<T>
}

export function getTaskComments(
    workspaceId: string,
    projectId: string,
    taskId: string,
): Promise<TaskComment[]> {
    return request(commentsUrl(workspaceId, projectId, taskId))
}

export function createTaskComment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    input: CreateTaskCommentInput,
): Promise<TaskComment> {
    return request(commentsUrl(workspaceId, projectId, taskId), 'POST', input)
}

export function updateTaskComment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    commentId: string,
    input: UpdateTaskCommentInput,
): Promise<TaskComment> {
    return request(
        `${commentsUrl(workspaceId, projectId, taskId)}/${encodeURIComponent(commentId)}`,
        'PATCH',
        input,
    )
}

export function deleteTaskComment(
    workspaceId: string,
    projectId: string,
    taskId: string,
    commentId: string,
): Promise<void> {
    return request(
        `${commentsUrl(workspaceId, projectId, taskId)}/${encodeURIComponent(commentId)}`,
        'DELETE',
    )
}