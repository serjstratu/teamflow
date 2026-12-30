import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
    createTaskComment,
    deleteTaskComment,
    getTaskComments,
    updateTaskComment,
} from './task-comments.service.ts'

describe('task comments service', () => {
    const workspaceId = 'workspace-123'
    const projectId = 'project-123'
    const taskId = 'task-123'
    const commentId = 'comment-123'

    const baseUrl = `/api/workspaces/${workspaceId}/projects/${projectId}/tasks/${taskId}/comments`

    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn())
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
    })

    describe('getTaskComments', () => {
        it('should return task comments', async () => {
            const response = [
                {
                    id: commentId,
                    taskId,
                    userId: 'user-123',
                    content: 'Test comment',
                },
            ]

            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                headers: { get: vi.fn().mockReturnValue('application/json') },
                json: vi.fn().mockResolvedValue(response),
            } as unknown as Response)

            await expect(
                getTaskComments(workspaceId, projectId, taskId),
            ).resolves.toEqual(response)

            expect(fetch).toHaveBeenCalledWith(baseUrl, {
                method: 'GET',
                credentials: 'include',
            })
        })

        it('should encode IDs in URL', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                headers: { get: vi.fn().mockReturnValue('application/json') },
                json: vi.fn().mockResolvedValue([]),
            } as unknown as Response)

            await getTaskComments('workspace/1', 'project/1', 'task/1')

            expect(fetch).toHaveBeenCalledWith(
                '/api/workspaces/workspace%2F1/projects/project%2F1/tasks/task%2F1/comments',
                expect.any(Object),
            )
        })
    })

    describe('createTaskComment', () => {
        it('should create a task comment', async () => {
            const input = { content: 'New comment' }
            const response = { id: commentId, ...input }

            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                headers: { get: vi.fn().mockReturnValue('application/json') },
                json: vi.fn().mockResolvedValue(response),
            } as unknown as Response)

            await expect(
                createTaskComment(workspaceId, projectId, taskId, input),
            ).resolves.toEqual(response)

            expect(fetch).toHaveBeenCalledWith(baseUrl, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(input),
            })
        })
    })

    describe('updateTaskComment', () => {
        it('should update a task comment', async () => {
            const input = { content: 'Updated comment' }
            const response = { id: commentId, ...input }

            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                headers: { get: vi.fn().mockReturnValue('application/json') },
                json: vi.fn().mockResolvedValue(response),
            } as unknown as Response)

            await expect(
                updateTaskComment(workspaceId, projectId, taskId, commentId, input),
            ).resolves.toEqual(response)

            expect(fetch).toHaveBeenCalledWith(`${baseUrl}/${commentId}`, {
                method: 'PATCH',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(input),
            })
        })
    })

    describe('deleteTaskComment', () => {
        it('should delete a task comment', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                status: 204,
            } as Response)

            await expect(
                deleteTaskComment(workspaceId, projectId, taskId, commentId),
            ).resolves.toBeUndefined()

            expect(fetch).toHaveBeenCalledWith(`${baseUrl}/${commentId}`, {
                method: 'DELETE',
                credentials: 'include',
            })
        })
    })

    describe('error handling', () => {
        it('should throw an error when session has expired', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: false,
                status: 401,
                json: vi.fn().mockRejectedValue(new Error('Unauthorized')),
            } as unknown as Response)

            await expect(
                getTaskComments(workspaceId, projectId, taskId),
            ).rejects.toThrow(
                'Your session has expired. Please sign in again.',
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

            await expect(
                getTaskComments(workspaceId, projectId, taskId),
            ).rejects.toThrow('Internal server error')
        })

        it('should join server validation messages', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: false,
                status: 400,
                json: vi.fn().mockResolvedValue({
                    message: ['Comment is required', 'Invalid content'],
                }),
            } as unknown as Response)

            await expect(
                createTaskComment(workspaceId, projectId, taskId, {
                    content: '',
                }),
            ).rejects.toThrow('Comment is required Invalid content')
        })

        it('should use fallback message when response body is invalid', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: false,
                status: 500,
                json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
            } as unknown as Response)

            await expect(
                getTaskComments(workspaceId, projectId, taskId),
            ).rejects.toThrow('Unable to complete the comment request.')
        })

        it('should throw an error when response content type is unexpected', async () => {
            vi.mocked(fetch).mockResolvedValue({
                ok: true,
                headers: { get: vi.fn().mockReturnValue('text/html') },
            } as unknown as Response)

            await expect(
                getTaskComments(workspaceId, projectId, taskId),
            ).rejects.toThrow(
                'The comment API returned an unexpected response. Please try again.',
            )
        })
    })
})
