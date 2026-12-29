import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { TasksService } from './tasks.service.js'
import { TaskCommentsService } from './task-comments.service.js'

describe('TaskCommentsService', () => {
    let service: TaskCommentsService

    const prismaMock = {
        taskComment: {
            findMany: vi.fn(),
            create: vi.fn(),
            findFirst: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        },
    }

    const tasksServiceMock = {
        findOne: vi.fn(),
    }

    beforeEach(() => {
        vi.clearAllMocks()

        service = new TaskCommentsService(
            prismaMock as unknown as PrismaService,
            tasksServiceMock as unknown as TasksService,
        )
    })

    describe('findAll', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const userId = 'user-1'

        const comments = [
            {
                id: 'comment-1',
                taskId,
                userId,
                content: 'First comment',
                createdAt: new Date('2026-12-28T10:00:00.000Z'),
                updatedAt: new Date('2026-12-28T10:00:00.000Z'),
                user: {
                    id: userId,
                    username: 'serj',
                    firstName: 'Serj',
                    lastName: 'Admin',
                    avatar: null,
                },
            },
        ]

        beforeEach(() => {
            tasksServiceMock.findOne.mockResolvedValue({
                id: taskId,
            })

            prismaMock.taskComment.findMany.mockResolvedValue(comments)
        })

        it('should returns comments from an accessible task', async () => {
            await expect(
                service.findAll(workspaceId, projectId, taskId, userId),
            ).resolves.toEqual(comments)

            expect(tasksServiceMock.findOne).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
            )

            expect(prismaMock.taskComment.findMany).toHaveBeenCalledWith({
                where: { taskId },
                orderBy: { createdAt: 'asc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            firstName: true,
                            lastName: true,
                            avatar: { select: { id: true } },
                        },
                    },
                },
            })
        })

        it('should rejects when the user does not have access to the task', async () => {
            tasksServiceMock.findOne.mockRejectedValue(
                new Error('Access denied'),
            )

            await expect(
                service.findAll(workspaceId, projectId, taskId, userId),
            ).rejects.toThrow('Access denied')

            expect(prismaMock.taskComment.findMany).not.toHaveBeenCalled()
        })
    })

    describe('create', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const userId = 'user-1'

        const input = {
            content: 'New comment',
        }

        const createdComment = {
            id: 'comment-1',
            taskId,
            userId,
            content: input.content,
            createdAt: new Date('2026-12-29T10:00:00.000Z'),
            updatedAt: new Date('2026-12-29T10:00:00.000Z'),
            user: {
                id: userId,
                username: 'serj',
                firstName: 'Serj',
                lastName: 'Admin',
                avatar: null,
            },
        }

        beforeEach(() => {
            tasksServiceMock.findOne.mockResolvedValue({
                id: taskId,
            })

            prismaMock.taskComment.create.mockResolvedValue(createdComment)
        })

        it('should creates a comment for an accessible task', async () => {
            await expect(
                service.create(workspaceId, projectId, taskId, userId, input),
            ).resolves.toEqual(createdComment)

            expect(tasksServiceMock.findOne).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
            )

            expect(prismaMock.taskComment.create).toHaveBeenCalledWith({
                data: {
                    taskId,
                    userId,
                    content: input.content,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            firstName: true,
                            lastName: true,
                            avatar: { select: { id: true } },
                        },
                    },
                },
            })
        })

        it('should rejects when the user does not have access to the task', async () => {
            tasksServiceMock.findOne.mockRejectedValue(
                new Error('Access denied'),
            )

            await expect(
                service.create(workspaceId, projectId, taskId, userId, input),
            ).rejects.toThrow('Access denied')

            expect(prismaMock.taskComment.create).not.toHaveBeenCalled()
        })
    })

    describe('update', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const commentId = 'comment-1'
        const userId = 'user-1'

        const input = {
            content: 'Updated comment',
        }

        const comment = {
            id: commentId,
            taskId,
            userId,
            content: 'Old comment',
        }

        const updatedComment = {
            ...comment,
            content: input.content,
            updatedAt: new Date('2026-12-29T11:00:00.000Z'),
            user: {
                id: userId,
                username: 'serj',
                firstName: 'Serj',
                lastName: 'Admin',
                avatar: null,
            },
        }

        beforeEach(() => {
            tasksServiceMock.findOne.mockResolvedValue({ id: taskId })
            prismaMock.taskComment.findFirst.mockResolvedValue(comment)
            prismaMock.taskComment.update.mockResolvedValue(updatedComment)
        })

        it('should updates a comment owned by the current user', async () => {
            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).resolves.toEqual(updatedComment)

            expect(prismaMock.taskComment.findFirst).toHaveBeenCalledWith({
                where: {
                    id: commentId,
                    taskId,
                },
            })

            expect(prismaMock.taskComment.update).toHaveBeenCalledWith({
                where: { id: commentId },
                data: {
                    content: input.content,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            firstName: true,
                            lastName: true,
                            avatar: { select: { id: true } },
                        },
                    },
                },
            })
        })

        it('should throws NotFoundException when the comment does not exist', async () => {
            prismaMock.taskComment.findFirst.mockResolvedValue(null)

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('Comment not found')

            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })

        it('should throws ForbiddenException when the comment belongs to another user', async () => {
            prismaMock.taskComment.findFirst.mockResolvedValue({
                ...comment,
                userId: 'another-user',
            })

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('You can only edit your own comments')

            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })

        it('should rejects when the user does not have access to the task', async () => {
            tasksServiceMock.findOne.mockRejectedValue(
                new Error('Access denied'),
            )

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('Access denied')

            expect(prismaMock.taskComment.findFirst).not.toHaveBeenCalled()
            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })
    })

    describe('update', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const commentId = 'comment-1'
        const userId = 'user-1'

        const input = {
            content: 'Updated comment',
        }

        const comment = {
            id: commentId,
            taskId,
            userId,
            content: 'Old comment',
        }

        const updatedComment = {
            ...comment,
            content: input.content,
            updatedAt: new Date('2026-12-29T11:00:00.000Z'),
            user: {
                id: userId,
                username: 'serj',
                firstName: 'Serj',
                lastName: 'Admin',
                avatar: null,
            },
        }

        beforeEach(() => {
            tasksServiceMock.findOne.mockResolvedValue({ id: taskId })
            prismaMock.taskComment.findFirst.mockResolvedValue(comment)
            prismaMock.taskComment.update.mockResolvedValue(updatedComment)
        })

        it('should updates a comment owned by the current user', async () => {
            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).resolves.toEqual(updatedComment)

            expect(prismaMock.taskComment.findFirst).toHaveBeenCalledWith({
                where: {
                    id: commentId,
                    taskId,
                },
            })

            expect(prismaMock.taskComment.update).toHaveBeenCalledWith({
                where: { id: commentId },
                data: {
                    content: input.content,
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            firstName: true,
                            lastName: true,
                            avatar: { select: { id: true } },
                        },
                    },
                },
            })
        })

        it('should throws NotFoundException when the comment does not exist', async () => {
            prismaMock.taskComment.findFirst.mockResolvedValue(null)

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('Comment not found')

            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })

        it('throws ForbiddenException when the comment belongs to another user', async () => {
            prismaMock.taskComment.findFirst.mockResolvedValue({
                ...comment,
                userId: 'another-user',
            })

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('You can only edit your own comments')

            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })

        it('rejects when the user does not have access to the task', async () => {
            tasksServiceMock.findOne.mockRejectedValue(
                new Error('Access denied'),
            )

            await expect(
                service.update(
                    workspaceId,
                    projectId,
                    taskId,
                    commentId,
                    userId,
                    input,
                ),
            ).rejects.toThrow('Access denied')

            expect(prismaMock.taskComment.findFirst).not.toHaveBeenCalled()
            expect(prismaMock.taskComment.update).not.toHaveBeenCalled()
        })
    })
})