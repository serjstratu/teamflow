import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Request } from 'express'

import type { AuthUser } from '../auth/auth.types.js'
import { TasksController } from './tasks.controller.js'
import { TasksService } from './tasks.service.js'

describe('TasksController', () => {
    let controller: TasksController

    const tasksServiceMock = {
        create: vi.fn(),
        findAll: vi.fn(),
        getAssignableMembers: vi.fn(),
        findOne: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
    }

    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const taskId = 'task-1'
    const userId = 'user-1'

    const request = {
        user: { id: userId },
    } as Request & { user: AuthUser }

    const validBody = {
        title: 'Implement task comments',
        description: 'Add comments functionality',
        priority: 'IMPORTANT' as const,
        assignees: ['user-2'],
        mainAssigneeId: 'user-2',
    }

    beforeEach(() => {
        vi.resetAllMocks()

        controller = new TasksController(
            tasksServiceMock as unknown as TasksService,
        )
    })

    describe('create', () => {
        it('should create a task and return the task', async () => {
            const task = { id: taskId, ...validBody }

            tasksServiceMock.create.mockResolvedValue(task)

            const result = await controller.create(
                workspaceId,
                projectId,
                request,
                validBody,
            )

            expect(result).toEqual(task)
            expect(tasksServiceMock.create).toHaveBeenCalledOnce()
            expect(tasksServiceMock.create).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                userId,
                validBody,
            )
        })

        it('should trim task fields', async () => {
            tasksServiceMock.create.mockResolvedValue({})

            await controller.create(
                workspaceId,
                projectId,
                request,
                {
                    ...validBody,
                    title: '  Implement task comments  ',
                    description: '  Add comments functionality  ',
                },
            )

            expect(tasksServiceMock.create).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                userId,
                validBody,
            )
        })

        it('should apply default values when optional fields are omitted', async () => {
            tasksServiceMock.create.mockResolvedValue({})

            await controller.create(
                workspaceId,
                projectId,
                request,
                { title: 'New task' },
            )

            expect(tasksServiceMock.create).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                userId,
                {
                    title: 'New task',
                    description: undefined,
                    priority: 'NOT_URGENT',
                    assignees: [],
                    mainAssigneeId: null,
                },
            )
        })

        it.each([null, [], 'task', 123])(
            'should reject an invalid body: %s',
            async body => {
                await expect(
                    controller.create(
                        workspaceId,
                        projectId,
                        request,
                        body,
                    ),
                ).rejects.toThrow(BadRequestException)

                expect(tasksServiceMock.create).not.toHaveBeenCalled()
            },
        )

        it.each([
            { title: '' },
            { title: '   ' },
            { title: 'a'.repeat(201) },
            { priority: 'INVALID' },
            { description: 123 },
            { assignees: 'user-2' },
            { assignees: ['user-2', 'user-2'] },
            { mainAssigneeId: 'user-3' },
            { extra: 'value' },
        ])('should reject invalid task fields: %s', async fields => {
            await expect(
                controller.create(
                    workspaceId,
                    projectId,
                    request,
                    { ...validBody, ...fields },
                ),
            ).rejects.toThrow(BadRequestException)

            expect(tasksServiceMock.create).not.toHaveBeenCalled()
        })
    })

    describe('findAll', () => {
        it('should return project tasks', async () => {
            const tasks = [{ id: taskId, title: 'Task 1' }]

            tasksServiceMock.findAll.mockResolvedValue(tasks)

            const result = await controller.findAll(
                workspaceId,
                projectId,
                request,
            )

            expect(result).toEqual(tasks)
            expect(tasksServiceMock.findAll).toHaveBeenCalledOnce()
            expect(tasksServiceMock.findAll).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                userId,
            )
        })
    })

    describe('getAssignableMembers', () => {
        it('should return assignable members', async () => {
            const assignees = [{ id: 'user-2', username: 'john' }]

            tasksServiceMock.getAssignableMembers.mockResolvedValue(assignees)

            const result = await controller.getAssignableMembers(
                workspaceId,
                projectId,
                request,
            )

            expect(result).toEqual({ assignees })
            expect(
                tasksServiceMock.getAssignableMembers,
            ).toHaveBeenCalledOnce()
            expect(
                tasksServiceMock.getAssignableMembers,
            ).toHaveBeenCalledWith(workspaceId, projectId, userId)
        })
    })

    describe('findOne', () => {
        it('should return a task by ID', async () => {
            const task = { id: taskId, title: 'Task 1' }

            tasksServiceMock.findOne.mockResolvedValue(task)

            const result = await controller.findOne(
                workspaceId,
                projectId,
                taskId,
                request,
            )

            expect(result).toEqual(task)
            expect(tasksServiceMock.findOne).toHaveBeenCalledOnce()
            expect(tasksServiceMock.findOne).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
            )
        })
    })

    describe('update', () => {
        it('should update a task and return the updated task', async () => {
            const updateBody = {
                title: 'Updated task title',
                status: 'IN_PROGRESS' as const,
            }
            const task = { id: taskId, ...updateBody }

            tasksServiceMock.update.mockResolvedValue(task)

            const result = await controller.update(
                workspaceId,
                projectId,
                taskId,
                request,
                updateBody,
            )

            expect(result).toEqual(task)
            expect(tasksServiceMock.update).toHaveBeenCalledOnce()
            expect(tasksServiceMock.update).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
                updateBody,
            )
        })

        it('should trim task fields', async () => {
            tasksServiceMock.update.mockResolvedValue({})

            await controller.update(
                workspaceId,
                projectId,
                taskId,
                request,
                { title: '  Updated task title  ' },
            )

            expect(tasksServiceMock.update).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
                { title: 'Updated task title' },
            )
        })

        it.each([null, [], 'task', 123])(
            'should reject an invalid body: %s',
            async body => {
                await expect(
                    controller.update(
                        workspaceId,
                        projectId,
                        taskId,
                        request,
                        body,
                    ),
                ).rejects.toThrow(BadRequestException)

                expect(tasksServiceMock.update).not.toHaveBeenCalled()
            },
        )

        it.each([
            {},
            { title: '' },
            { title: 'a'.repeat(201) },
            { status: 'INVALID' },
            { priority: 'INVALID' },
            { description: 123 },
            { assignees: 'user-2' },
            { assignees: ['user-2', 'user-2'] },
            { mainAssigneeId: 123 },
            { extra: 'value' },
        ])('should reject invalid task fields: %s', async body => {
            await expect(
                controller.update(
                    workspaceId,
                    projectId,
                    taskId,
                    request,
                    body,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(tasksServiceMock.update).not.toHaveBeenCalled()
        })
    })

    describe('remove', () => {
        it('should remove a task', async () => {
            const response = { success: true }

            tasksServiceMock.remove.mockResolvedValue(response)

            const result = await controller.remove(
                workspaceId,
                projectId,
                taskId,
                request,
            )

            expect(result).toEqual(response)
            expect(tasksServiceMock.remove).toHaveBeenCalledOnce()
            expect(tasksServiceMock.remove).toHaveBeenCalledWith(
                workspaceId,
                projectId,
                taskId,
                userId,
            )
        })
    })
})
