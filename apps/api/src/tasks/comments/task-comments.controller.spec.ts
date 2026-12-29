import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Request } from 'express'

import type { AuthUser } from '../../auth/auth.types.js'
import { TaskCommentsController } from './task-comments.controller.js'
import { TaskCommentsService } from './task-comments.service.js'

describe('TaskCommentsController', () => {
    let controller: TaskCommentsController

    const taskCommentsServiceMock = {
        findAll: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
    }

    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const taskId = 'task-1'
    const commentId = 'comment-1'
    const userId = 'user-1'

    const request = {
        user: { id: userId },
    } as Request & { user: AuthUser }

    const validBody = {
        content: 'This is a comment',
    }

    beforeEach(() => {
        vi.resetAllMocks()

        controller = new TaskCommentsController(
            taskCommentsServiceMock as unknown as TaskCommentsService,
        )
    })

    describe('findAll', () => {
        it('should return task comments', async () => {
            const comments = [{ id: commentId, content: validBody.content }]

            taskCommentsServiceMock.findAll.mockResolvedValue(comments)

            const result = await controller.findAll(
                workspaceId,
                projectId,
                taskId,
                request,
            )

            expect(result).toEqual(comments)
            expect(taskCommentsServiceMock.findAll).toHaveBeenCalledOnce()
            expect(taskCommentsServiceMock.findAll).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
            )
        })
    })

    describe('create', () => {
        it('should create a comment and return the comment', async () => {
            const comment = { id: commentId, ...validBody }

            taskCommentsServiceMock.create.mockResolvedValue(comment)

            const result = await controller.create(
                workspaceId,
                projectId,
                taskId,
                request,
                validBody,
            )

            expect(result).toEqual(comment)
            expect(taskCommentsServiceMock.create).toHaveBeenCalledOnce()
            expect(taskCommentsServiceMock.create).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
                validBody,
            )
        })

        it('should trim comment content', async () => {
            taskCommentsServiceMock.create.mockResolvedValue({})

            await controller.create(
                workspaceId,
                projectId,
                taskId,
                request,
                { content: '  This is a comment  ' },
            )

            expect(taskCommentsServiceMock.create).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
                validBody,
            )
        })

        it.each([null, [], 'comment', 123])(
            'should reject an invalid body: %s',
            async body => {
                await expect(
                    controller.create(
                        workspaceId,
                        projectId,
                        taskId,
                        request,
                        body,
                    ),
                ).rejects.toThrow(BadRequestException)

                expect(taskCommentsServiceMock.create).not.toHaveBeenCalled()
            },
        )

        it.each([
            { content: '' },
            { content: '   ' },
            { content: 'a'.repeat(5001) },
            { content: 'Valid comment', extra: 'value' },
        ])('should reject invalid comment fields: %s', async body => {
            await expect(
                controller.create(
                    workspaceId,
                    projectId,
                    taskId,
                    request,
                    body,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(taskCommentsServiceMock.create).not.toHaveBeenCalled()
        })
    })

    describe('update', () => {
        it('should update a comment and return the updated comment', async () => {
            const comment = { id: commentId, ...validBody }

            taskCommentsServiceMock.update.mockResolvedValue(comment)

            const result = await controller.update(
                workspaceId,
                projectId,
                taskId,
                commentId,
                request,
                validBody,
            )

            expect(result).toEqual(comment)
            expect(taskCommentsServiceMock.update).toHaveBeenCalledOnce()
            expect(taskCommentsServiceMock.update).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                commentId,
                userId,
                validBody,
            )
        })

        it('should trim comment content', async () => {
            taskCommentsServiceMock.update.mockResolvedValue({})

            await controller.update(
                workspaceId,
                projectId,
                taskId,
                commentId,
                request,
                { content: '  Updated comment  ' },
            )

            expect(taskCommentsServiceMock.update).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                commentId,
                userId,
                { content: 'Updated comment' },
            )
        })

        it.each([
            { content: '' },
            { content: '   ' },
            { content: 'a'.repeat(5001) },
            { content: 'Valid comment', extra: 'value' },
        ])('should reject invalid comment fields: %s', async body => {
            await expect(
                controller.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    request,
                    body,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(taskCommentsServiceMock.update).not.toHaveBeenCalled()
        })
    })

    describe('remove', () => {
        it('should remove a comment', async () => {
            const response = { success: true }

            taskCommentsServiceMock.remove.mockResolvedValue(response)

            const result = await controller.remove(
                workspaceId,
                projectId,
                taskId,
                commentId,
                request,
            )

            expect(result).toEqual(response)
            expect(taskCommentsServiceMock.remove).toHaveBeenCalledOnce()
            expect(taskCommentsServiceMock.remove).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                commentId,
                userId,
            )
        })
    })
})