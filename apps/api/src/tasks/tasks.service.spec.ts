import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { parseCreateTaskDto } from './dto/create-task.dto.js'
import { TasksService } from './tasks.service.js'

describe('TasksService', () => {
    let service: TasksService
    const assigneesInclude = {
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
    }

    const includeTaskRelations = {
        assignees: assigneesInclude,
        labels: {
            include: {
                label: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                        category: true,
                    },
                },
            },
        },
    }

    const prismaMock = {
        workspaceMember: {
            findFirst: vi.fn(),
            findMany: vi.fn(),
        },
        workspaceLabel: {
            findMany: vi.fn(),
        },
        project: {
            findFirst: vi.fn(),
        },
        task: {
            create: vi.fn(),
            findMany: vi.fn(),
            findFirst: vi.fn(),
            update: vi.fn(),
        },
        taskAssignee: { findMany: vi.fn() },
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
            assignees: [],
            mainAssigneeId: null,
        }

        const task = {
            id: 'task-1',
            projectId,
            title: input.title,
            description: input.description,
            status: 'TODO',
            priority: input.priority,
            createdById: userId,
            labels: [],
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
                select: { id: true, visibility: true },
            })

            expect(prismaMock.task.create).toHaveBeenCalledWith({
                data: {
                    projectId,
                    title: input.title,
                    description: input.description,
                    priority: input.priority,
                    createdById: userId,
                },
                include: includeTaskRelations,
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
                parseCreateTaskDto(inputWithoutPriority),
            )

            expect(prismaMock.task.create).toHaveBeenCalledWith({
                data: {
                    projectId,
                    title: inputWithoutPriority.title,
                    description: undefined,
                    priority: 'NOT_URGENT',
                    createdById: userId,
                },
                include: includeTaskRelations,
            })
        })

        it('creates assignments with one main assignee', async () => {
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId, visibility: 'WORKSPACE' })
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                { user: { id: 'member-1' } }, { user: { id: 'member-2' } },
            ])
            await service.create(workspaceId, projectId, userId, {
                ...input, assignees: ['member-1', 'member-2'], mainAssigneeId: 'member-2',
            })
            expect(prismaMock.task.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({
                    assignees: { create: [
                        { userId: 'member-1', isMain: false },
                        { userId: 'member-2', isMain: true },
                    ] },
                }),
            }))
        })

        it('stores a due date as a calendar date', async () => {
            await service.create(workspaceId, projectId, userId, {
                ...input, assignees: [], mainAssigneeId: null, dueDate: '2026-12-31',
            })
            expect(prismaMock.task.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ dueDate: new Date('2026-12-31T00:00:00.000Z') }),
            }))
        })

        it('rejects an assignee outside the project', async () => {
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId, visibility: 'RESTRICTED' })
            prismaMock.workspaceMember.findMany.mockResolvedValue([])
            await expect(service.create(workspaceId, projectId, userId, {
                ...input, assignees: ['other'], mainAssigneeId: null,
            })).rejects.toThrow(BadRequestException)
            expect(prismaMock.task.create).not.toHaveBeenCalled()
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

        it('should allow multiple AREA and DISCIPLINE labels', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'AREA' },
                { id: 'label-2', category: 'AREA' },
                { id: 'label-3', category: 'DISCIPLINE' },
            ])

            await service.create(workspaceId, projectId, userId, {
                ...input,
                labelIds: ['label-1', 'label-2', 'label-3'],
            })

            expect(prismaMock.workspaceLabel.findMany).toHaveBeenCalledWith({
                where: {
                    id: { in: ['label-1', 'label-2', 'label-3'] },
                    workspaceId,
                },
                select: { id: true, category: true },
            })
        })

        it('should allow only one TYPE label', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'TYPE' },
            ])

            await service.create(workspaceId, projectId, userId, {
                ...input,
                labelIds: ['label-1'],
            })
        })

        it('should reject labels from another workspace or missing labels', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'AREA' },
            ])

            await expect(
                service.create(workspaceId, projectId, userId, {
                    ...input,
                    labelIds: ['label-1', 'label-2'],
                }),
            ).rejects.toThrow(BadRequestException)

            expect(prismaMock.task.create).not.toHaveBeenCalled()
        })

        it('should reject multiple TYPE labels', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'TYPE' },
                { id: 'label-2', category: 'TYPE' },
            ])

            await expect(
                service.create(workspaceId, projectId, userId, {
                    ...input,
                    labelIds: ['label-1', 'label-2'],
                }),
            ).rejects.toThrow(BadRequestException)

            expect(prismaMock.task.create).not.toHaveBeenCalled()
        })

        it('should create task with labels', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'AREA' },
                { id: 'label-2', category: 'DISCIPLINE' },
            ])

            await service.create(workspaceId, projectId, userId, {
                ...input,
                labelIds: ['label-1', 'label-2'],
            })

            expect(prismaMock.task.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        labels: {
                            create: [
                                {
                                    label: {
                                        connect: { id: 'label-1' },
                                    },
                                },
                                {
                                    label: {
                                        connect: { id: 'label-2' },
                                    },
                                },
                            ],
                        },
                    }),
                }),
            )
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
                labels: [],
            },
            {
                id: 'task-2',
                projectId,
                title: 'Second task',
                deletedAt: null,
                labels: [],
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
                include: {
                    assignees: assigneesInclude,
                    labels: {
                        include: {
                            label: {
                                select: {
                                    id: true,
                                    name: true,
                                    color: true,
                                    category: true,
                                },
                            },
                        },
                    },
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

    describe('findOne', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const userId = 'user-1'
        const task = {
            id: taskId,
            projectId,
            title: 'Task',
            deletedAt: null,
            labels: [],
        }

        beforeEach(() => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({ id: 'membership-1' })
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId })
            prismaMock.task.findFirst.mockResolvedValue(task)
        })

        it('should return an active task from an accessible project', async () => {
            await expect(
                service.findOne(workspaceId, projectId, taskId, userId),
            ).resolves.toEqual(task)

            expect(prismaMock.task.findFirst).toHaveBeenCalledWith({
                where: { id: taskId, projectId, deletedAt: null },
                include: {
                    assignees: assigneesInclude,
                    labels: {
                        include: {
                            label: {
                                select: {
                                    id: true,
                                    name: true,
                                    color: true,
                                    category: true,
                                },
                            },
                        },
                    },
                },
            })
        })

        it('should reject when the task does not exist or is deleted', async () => {
            prismaMock.task.findFirst.mockResolvedValue(null)

            await expect(
                service.findOne(workspaceId, projectId, taskId, userId),
            ).rejects.toThrow(NotFoundException)
        })

        it('should reject users without project access before looking up the task', async () => {
            prismaMock.project.findFirst.mockResolvedValue(null)

            await expect(
                service.findOne(workspaceId, projectId, taskId, userId),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.findFirst).not.toHaveBeenCalled()
        })

        it('should flatten task labels', async () => {
            const taskWithLabels = {
                ...task,
                labels: [
                    {
                        label: {
                            id: 'label-1',
                            name: 'Frontend',
                            color: '#22C55E',
                            category: 'AREA',
                        },
                    },
                ],
            }

            prismaMock.task.findFirst.mockResolvedValue(taskWithLabels)

            await expect(
                service.findOne(workspaceId, projectId, taskId, userId),
            ).resolves.toEqual({
                ...task,
                labels: [
                    {
                        id: 'label-1',
                        name: 'Frontend',
                        color: '#22C55E',
                        category: 'AREA',
                    },
                ],
            })
        })
    })

    describe('update', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const userId = 'user-1'
        const input = {
            title: 'Updated task',
            description: 'Updated description',
            status: 'IN_PROGRESS' as const,
            priority: 'URGENT' as const,
        }
        const updatedTask = {
            id: taskId,
            projectId,
            ...input,
            labels: [],
        }

        beforeEach(() => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({ id: 'membership-1' })
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId })
            prismaMock.task.findFirst.mockResolvedValue({ id: taskId })
            prismaMock.task.update.mockResolvedValue(updatedTask)
        })

        it('should update an active task in an accessible project', async () => {
            await expect(
                service.update(workspaceId, projectId, taskId, userId, input),
            ).resolves.toEqual(updatedTask)

            expect(prismaMock.task.findFirst).toHaveBeenCalledWith({
                where: { id: taskId, projectId, deletedAt: null },
                select: { id: true },
            })
            expect(prismaMock.task.update).toHaveBeenCalledWith({
                where: { id: taskId },
                data: input,
                include: includeTaskRelations,
            })
        })

        it('changes the main assignee without replacing the requested member list', async () => {
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId, visibility: 'WORKSPACE' })
            prismaMock.taskAssignee.findMany.mockResolvedValue([
                { userId: 'member-1', isMain: true }, { userId: 'member-2', isMain: false },
            ])
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                { user: { id: 'member-1' } }, { user: { id: 'member-2' } },
            ])
            await service.update(workspaceId, projectId, taskId, userId, { mainAssigneeId: 'member-2' })
            expect(prismaMock.task.update).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ assignees: { deleteMany: {}, create: [
                    { userId: 'member-1', isMain: false }, { userId: 'member-2', isMain: true },
                ] } }),
            }))
        })

        it('clears a due date', async () => {
            await service.update(workspaceId, projectId, taskId, userId, { dueDate: null })
            expect(prismaMock.task.update).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ dueDate: null }),
            }))
        })

        it('should reject when the task does not exist or is deleted', async () => {
            prismaMock.task.findFirst.mockResolvedValue(null)

            await expect(
                service.update(workspaceId, projectId, taskId, userId, input),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.update).not.toHaveBeenCalled()
        })

        it('should replace task labels', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'AREA' },
                { id: 'label-2', category: 'DISCIPLINE' },
            ])

            await service.update(workspaceId, projectId, taskId, userId, {
                labelIds: ['label-1', 'label-2'],
            })

            expect(prismaMock.workspaceLabel.findMany).toHaveBeenCalledWith({
                where: {
                    id: { in: ['label-1', 'label-2'] },
                    workspaceId,
                },
                select: {
                    id: true,
                    category: true,
                },
            })

            expect(prismaMock.task.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        labels: {
                            deleteMany: {},
                            create: [
                                { label: { connect: { id: 'label-1' } } },
                                { label: { connect: { id: 'label-2' } } },
                            ],
                        },
                    }),
                }),
            )
        })

        it('should clear task labels when an empty array is provided', async () => {
            await service.update(workspaceId, projectId, taskId, userId, {
                labelIds: [],
            })

            expect(prismaMock.workspaceLabel.findMany).not.toHaveBeenCalled()

            expect(prismaMock.task.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        labels: {
                            deleteMany: {},
                        },
                    }),
                }),
            )
        })

        it('should reject labels that do not belong to the workspace', async () => {
            prismaMock.workspaceLabel.findMany.mockResolvedValue([
                { id: 'label-1', category: 'AREA' },
            ])

            await expect(
                service.update(workspaceId, projectId, taskId, userId, {
                    labelIds: ['label-1', 'label-2'],
                }),
            ).rejects.toThrow(BadRequestException)

            expect(prismaMock.task.update).not.toHaveBeenCalled()
        })

        it('should return flattened task labels', async () => {
            const updatedTaskWithLabels = {
                ...updatedTask,
                labels: [
                    {
                        label: {
                            id: 'label-1',
                            name: 'Frontend',
                            color: '#22C55E',
                            category: 'AREA',
                        },
                    },
                ],
            }

            prismaMock.task.update.mockResolvedValue(updatedTaskWithLabels)

            await expect(
                service.update(workspaceId, projectId, taskId, userId, input),
            ).resolves.toEqual({
                ...updatedTask,
                labels: [
                    {
                        id: 'label-1',
                        name: 'Frontend',
                        color: '#22C55E',
                        category: 'AREA',
                    },
                ],
            })
        })
    })

    describe('remove', () => {
        const workspaceId = 'workspace-1'
        const projectId = 'project-1'
        const taskId = 'task-1'
        const userId = 'user-1'

        beforeEach(() => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({ id: 'membership-1' })
            prismaMock.project.findFirst.mockResolvedValue({ id: projectId })
            prismaMock.task.findFirst.mockResolvedValue({ id: taskId })
            prismaMock.task.update.mockResolvedValue({
                id: taskId,
                deletedAt: new Date('2026-01-01T00:00:00.000Z'),
            })
        })

        it('should soft delete an active task', async () => {
            const result = await service.remove(workspaceId, projectId, taskId, userId)

            expect(result).toMatchObject({ id: taskId, deletedAt: expect.any(Date) })
            expect(prismaMock.task.findFirst).toHaveBeenCalledWith({
                where: { id: taskId, projectId, deletedAt: null },
                select: { id: true },
            })
            expect(prismaMock.task.update).toHaveBeenCalledWith({
                where: { id: taskId },
                data: { deletedAt: expect.any(Date) },
            })
        })

        it('should reject when the task does not exist or is already deleted', async () => {
            prismaMock.task.findFirst.mockResolvedValue(null)

            await expect(
                service.remove(workspaceId, projectId, taskId, userId),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.task.update).not.toHaveBeenCalled()
        })
    })
})
