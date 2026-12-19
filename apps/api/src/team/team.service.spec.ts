import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { TeamService } from './team.service.js'

describe('TeamService', () => {
    let service: TeamService

    const prismaMock = {
        workspaceMember: {
            findFirst: vi.fn(),
            findMany: vi.fn(),
        },
    }

    const workspaceId = 'workspace-1'
    const viewerId = 'viewer-1'

    const createTask = (overrides = {}) => ({
        id: 'task-1',
        title: 'Implement authentication',
        status: 'TODO',
        priority: 'HIGH',
        dueDate: null,
        createdAt: new Date('2026-12-19T10:00:00.000Z'),
        project: {
            id: 'project-1',
            name: 'TeamFlow',
        },
        ...overrides,
    })

    const createMember = (
        userId: string,
        assignedTasks: { isMain: boolean; task: ReturnType<typeof createTask> }[] = [],
        role = 'MEMBER',
    ) => ({
        role,
        user: {
            id: userId,
            username: `user-${userId}`,
            firstName: 'John',
            lastName: 'Smith',
            assignedTasks,
        },
    })

    beforeEach(() => {
        vi.clearAllMocks()

        service = new TeamService(
            prismaMock as unknown as PrismaService,
        )

        prismaMock.workspaceMember.findFirst.mockResolvedValue({
            id: 'membership-1',
        })

        prismaMock.workspaceMember.findMany.mockResolvedValue([])
    })

    describe('findAll', () => {
        it('should return active workspace members', async () => {
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1'),
                createMember('user-2'),
            ])

            const result = await service.findAll(
                workspaceId,
                viewerId,
            )

            expect(result).toHaveLength(2)

            expect(result[0].user.id).toBe('user-1')
            expect(result[1].user.id).toBe('user-2')

            expect(
                prismaMock.workspaceMember.findMany,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        workspaceId,
                        status: 'ACTIVE',
                    },
                }),
            )
        })

        it('should include members without assigned tasks', async () => {
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1'),
            ])

            const result = await service.findAll(
                workspaceId,
                viewerId,
            )

            expect(result[0]).toEqual({
                user: {
                    id: 'user-1',
                    username: 'user-user-1',
                    firstName: 'John',
                    lastName: 'Smith',
                },
                role: 'MEMBER',
                workload: {
                    total: 0,
                    todo: 0,
                    inProgress: 0,
                    done: 0,
                    current: 0,
                },
                tasks: [],
            })
        })

        it('should calculate workload correctly', async () => {
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1', [
                    {
                        isMain: true,
                        task: createTask({
                            id: 'task-1',
                            status: 'TODO',
                        }),
                    },
                    {
                        isMain: false,
                        task: createTask({
                            id: 'task-2',
                            status: 'IN_PROGRESS',
                        }),
                    },
                    {
                        isMain: false,
                        task: createTask({
                            id: 'task-3',
                            status: 'DONE',
                        }),
                    },
                ]),
            ])

            const result = await service.findAll(
                workspaceId,
                viewerId,
            )

            expect(result[0].workload).toEqual({
                total: 3,
                todo: 1,
                inProgress: 1,
                done: 1,
                current: 2,
            })
        })

        it('should include task details and isMain flag', async () => {
            const task = createTask()

            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1', [
                    {
                        isMain: true,
                        task,
                    },
                ]),
            ])

            const result = await service.findAll(
                workspaceId,
                viewerId,
            )

            expect(result[0].tasks).toEqual([
                {
                    ...task,
                    isMain: true,
                },
            ])
        })

        it('should include a task for every assigned member', async () => {
            const task = createTask()

            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1', [
                    {
                        isMain: true,
                        task,
                    },
                ]),
                createMember('user-2', [
                    {
                        isMain: false,
                        task,
                    },
                ]),
            ])

            const result = await service.findAll(
                workspaceId,
                viewerId,
            )

            expect(result[0].tasks).toHaveLength(1)
            expect(result[1].tasks).toHaveLength(1)

            expect(result[0].tasks[0].id).toBe(task.id)
            expect(result[1].tasks[0].id).toBe(task.id)

            expect(result[0].tasks[0].isMain).toBe(true)
            expect(result[1].tasks[0].isMain).toBe(false)
        })

        it('should filter deleted tasks and inaccessible restricted projects', async () => {
            await service.findAll(workspaceId, viewerId)

            expect(
                prismaMock.workspaceMember.findMany,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    select: expect.objectContaining({
                        user: expect.objectContaining({
                            select: expect.objectContaining({
                                assignedTasks: expect.objectContaining({
                                    where: {
                                        task: {
                                            deletedAt: null,
                                            project: {
                                                workspaceId,
                                                OR: [
                                                    {
                                                        visibility: 'WORKSPACE',
                                                    },
                                                    {
                                                        visibility: 'RESTRICTED',
                                                        members: {
                                                            some: {
                                                                userId: viewerId,
                                                            },
                                                        },
                                                    },
                                                ],
                                            },
                                        },
                                    },
                                }),
                            }),
                        }),
                    }),
                }),
            )
        })

        it('should order members by first name and last name', async () => {
            await service.findAll(workspaceId, viewerId)

            expect(
                prismaMock.workspaceMember.findMany,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    orderBy: [
                        {
                            user: {
                                firstName: 'asc',
                            },
                        },
                        {
                            user: {
                                lastName: 'asc',
                            },
                        },
                    ],
                }),
            )
        })

        it('should throw ForbiddenException when user is not an active workspace member', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.findAll(workspaceId, viewerId),
            ).rejects.toThrow(ForbiddenException)

            expect(
                prismaMock.workspaceMember.findMany,
            ).not.toHaveBeenCalled()
        })

        it('should check membership using workspaceId and viewerId', async () => {
            await service.findAll(workspaceId, viewerId)

            expect(
                prismaMock.workspaceMember.findFirst,
            ).toHaveBeenCalledWith({
                where: {
                    workspaceId,
                    userId: viewerId,
                    status: 'ACTIVE',
                },
                select: {
                    id: true,
                },
            })
        })
    })

    describe('findOne', () => {
        it('returns the requested member and their workload', async () => {
            const task = createTask()
            prismaMock.workspaceMember.findMany.mockResolvedValue([
                createMember('user-1', [{ isMain: true, task }]),
            ])

            const result = await service.findOne(workspaceId, viewerId, 'user-1')

            expect(result.user.id).toBe('user-1')
            expect(result.workload).toEqual({
                total: 1, todo: 1, inProgress: 0, done: 0, current: 1,
            })
            expect(result.tasks).toEqual([{ ...task, isMain: true }])
            expect(prismaMock.workspaceMember.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { workspaceId, userId: 'user-1', status: 'ACTIVE' },
                }),
            )
        })

        it('returns not found for a missing or inactive member', async () => {
            await expect(service.findOne(workspaceId, viewerId, 'missing'))
                .rejects.toThrow(NotFoundException)
        })

        it('rejects viewers outside the workspace', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)
            await expect(service.findOne(workspaceId, viewerId, 'user-1'))
                .rejects.toThrow(ForbiddenException)
            expect(prismaMock.workspaceMember.findMany).not.toHaveBeenCalled()
        })
    })
})
