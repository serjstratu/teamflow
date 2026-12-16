import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { TasksService } from './tasks.service.js'

describe('TasksService', () => {
    let service: TasksService

    const prismaMock = {
        workspaceMember: {
            findFirst: vi.fn(),
        },
        project: {
            findFirst: vi.fn(),
        },
        task: {
            create: vi.fn(),
            findMany: vi.fn(),
        },
    }

    beforeEach(() => {
        vi.clearAllMocks()

        service = new TasksService(prismaMock as unknown as PrismaService)
    })

    describe('create', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const userId = 'user-1'

        const input = {
            title: 'Implement task management',
            description: 'Create the initial task API',
            priority: 'IMPORTANT' as const,
        }

        const task = {
            id: 'task-1',
            projectId,
            title: input.title,
            description: input.description,
            status: 'TODO',
            priority: input.priority,
            createdById: userId,
        }

        beforeEach(() => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.project.findFirst.mockResolvedValue({
                id: projectId,
            })

            prismaMock.task.create.mockResolvedValue(task)
        })

        it('should create a task in an accessible WORKSPACE project', async () => {
            await expect(
                service.create(workspaceId, projectId, userId, input),
            ).resolves.toEqual(task)

            expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
                where: {
                    workspaceId,
                    userId,
                    status: 'ACTIVE',
                },
                select: { id: true },
            })

            expect(prismaMock.project.findFirst).toHaveBeenCalledWith({
                where: {
                    id: projectId,
                    workspaceId,
                    OR: [
                        { visibility: 'WORKSPACE' },
                        {
                            visibility: 'RESTRICTED',
                            members: {
                                some: { userId },
                            },
                        },
                    ],
                },
                select: { id: true },
            })

            expect(prismaMock.task.create).toHaveBeenCalledWith({
                data: {
                    projectId,
                    title: input.title,
                    description: input.description,
                    priority: input.priority,
                    createdById: userId,
                },
            })

            expect(task.status).toBe('TODO')
        })

        it('should create a task with default priority when omitted', async () => {
            const inputWithoutPriority = {
                title: 'Review pull request',
            }

            await service.create(
                workspaceId,
                projectId,
                userId,
                inputWithoutPriority as typeof input,
            )

            expect(prismaMock.task.create).toHaveBeenCalledWith({
                data: {
                    projectId,
                    title: inputWithoutPriority.title,
                    description: undefined,
                    priority: undefined,
                    createdById: userId,
                },
            })
        })

        it('should reject users without active workspace membership', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.create(workspaceId, projectId, userId, input),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
            expect(prismaMock.task.create).not.toHaveBeenCalled()
        })

        it('should reject users without access to a RESTRICTED project', async () => {
            prismaMock.project.findFirst.mockResolvedValue(null)

            await expect(
                service.create(workspaceId, projectId, userId, input),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.create).not.toHaveBeenCalled()
        })

        it('should reject when the project does not exist in the workspace', async () => {
            prismaMock.project.findFirst.mockResolvedValue(null)

            await expect(
                service.create(workspaceId, projectId, userId, input),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.create).not.toHaveBeenCalled()
        })
    })

    describe('findAll', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const userId = 'user-1'

        const tasks = [
            {
                id: 'task-1',
                projectId,
                title: 'First task',
                deletedAt: null,
            },
            {
                id: 'task-2',
                projectId,
                title: 'Second task',
                deletedAt: null,
            },
        ]

        beforeEach(() => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.project.findFirst.mockResolvedValue({
                id: projectId,
            })

            prismaMock.task.findMany.mockResolvedValue(tasks)
        })

        it('should return active tasks from an accessible project', async () => {
            await expect(
                service.findAll(workspaceId, projectId, userId),
            ).resolves.toEqual(tasks)

            expect(prismaMock.task.findMany).toHaveBeenCalledWith({
                where: {
                    projectId,
                    deletedAt: null,
                },
                orderBy: {
                    createdAt: 'desc',
                },
            })
        })

        it('should reject users without active workspace membership', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.findAll(workspaceId, projectId, userId),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.task.findMany).not.toHaveBeenCalled()
        })

        it('should reject users without access to a RESTRICTED project', async () => {
            prismaMock.project.findFirst.mockResolvedValue(null)

            await expect(
                service.findAll(workspaceId, projectId, userId),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.findMany).not.toHaveBeenCalled()
        })
    })
})
