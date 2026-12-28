import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import type { CreateTaskDto } from './dto/create-task.dto.js'
import {UpdateTaskDto} from "./dto/update-task.dto.js";
import { PrismaService } from '../prisma/prisma.service.js'
import { avatarSelect } from '../users/avatar/avatar-image.js'

const assigneeInclude = {
    include: {
        user: { select: { id: true, username: true, firstName: true, lastName: true, avatar: avatarSelect } },
    },
} as const

@Injectable()
export class TasksService {
    constructor(private readonly prisma: PrismaService) {}

    private async checkProjectAccess(
        workspaceId: string,
        projectId: string,
        userId: string,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You do not have access to this workspace',
            )
        }

        const project = await this.prisma.project.findFirst({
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

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        return project
    }

    private async assignableMembers(
        workspaceId: string,
        projectId: string,
        visibility: 'WORKSPACE' | 'RESTRICTED',
    ) {
        const members = await this.prisma.workspaceMember.findMany({
            where: {
                workspaceId,
                status: 'ACTIVE',
                ...(visibility === 'RESTRICTED'
                    ? { user: { projectMemberships: { some: { projectId } } } }
                    : {}),
            },
            select: { user: { select: { id: true, username: true, firstName: true, lastName: true, avatar: avatarSelect } } },
            orderBy: [{ user: { firstName: 'asc' } }, { user: { lastName: 'asc' } }],
        })
        return members.map(({ user }) => user)
    }

    async getAssignableMembers(workspaceId: string, projectId: string, userId: string) {
        const project = await this.checkProjectAccess(workspaceId, projectId, userId)
        return this.assignableMembers(workspaceId, projectId, project.visibility)
    }

    private async validateAssignees(
        workspaceId: string,
        projectId: string,
        visibility: 'WORKSPACE' | 'RESTRICTED',
        assignees: string[],
        mainAssigneeId: string | null,
    ) {
        if (mainAssigneeId && !assignees.includes(mainAssigneeId)) {
            throw new BadRequestException('Main assignee must be included in assignees')
        }
        if (!assignees.length) return
        const members = await this.assignableMembers(workspaceId, projectId, visibility)
        const allowed = new Set(members.map((member) => member.id))
        if (assignees.some((id) => !allowed.has(id))) {
            throw new BadRequestException('Assignees must be active members of this project')
        }
    }

    private async validateLabels(
        workspaceId: string,
        labelIds: string[],
    ) {
        if (!labelIds.length) return

        const labels = await this.prisma.workspaceLabel.findMany({
            where: {
                id: { in: labelIds },
                workspaceId,
            },
            select: {
                id: true,
                category: true,
            },
        })

        if (labels.length !== labelIds.length) {
            throw new BadRequestException(
                'Labels must belong to this workspace',
            )
        }

        const typeLabels = labels.filter(
            (label) => label.category === 'TYPE',
        )

        if (typeLabels.length > 1) {
            throw new BadRequestException(
                'A task can have only one TYPE label',
            )
        }
    }

    async create(
        workspaceId: string,
        projectId: string,
        userId: string,
        input: CreateTaskDto,
    ) {
        const project = await this.checkProjectAccess(workspaceId, projectId, userId)

        await this.validateAssignees(
            workspaceId,
            projectId,
            project.visibility,
            input.assignees ?? [],
            input.mainAssigneeId ?? null,
        )

        await this.validateLabels(
            workspaceId,
            input.labelIds ?? [],
        )

        const task = await this.prisma.task.create({
            data: {
                projectId,
                title: input.title,
                description: input.description,
                priority: input.priority,
                createdById: userId,
                ...(input.dueDate
                    ? { dueDate: new Date(`${input.dueDate}T00:00:00.000Z`) }
                    : {}),
                ...(input.assignees?.length
                    ? {
                        assignees: {
                            create: input.assignees.map((userId) => ({
                                userId,
                                isMain: userId === input.mainAssigneeId,
                            })),
                        },
                    }
                    : {}),
                ...(input.labelIds?.length
                    ? {
                        labels: {
                            create: input.labelIds.map((labelId) => ({
                                label: {
                                    connect: { id: labelId },
                                },
                            })),
                        },
                    }
                    : {}),
            },
            include: {
                assignees: assigneeInclude,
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

        const { labels, ...taskData } = task

        return {
            ...taskData,
            labels: labels.map(({ label }) => label),
        }
    }

    async findAll(
        workspaceId: string,
        projectId: string,
        userId: string,
    ) {
        await this.checkProjectAccess(workspaceId, projectId, userId)

        const tasks = await this.prisma.task.findMany({
            where: {
                projectId,
                deletedAt: null,
            },
            orderBy: {
                createdAt: 'desc',
            },
            include: {
                assignees: assigneeInclude,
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

        return tasks.map(({ labels, ...task }) => ({
            ...task,
            labels: labels.map(({ label }) => label),
        }))
    }

    async findOne(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
    ) {
        await this.checkProjectAccess(workspaceId, projectId, userId)

        const task = await this.prisma.task.findFirst({
            where: {
                id: taskId,
                projectId,
                deletedAt: null,
            },
            include: {
                assignees: assigneeInclude,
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

        if (!task) {
            throw new NotFoundException('Task not found')
        }

        const { labels, ...taskData } = task

        return {
            ...taskData,
            labels: labels.map(({ label }) => label),
        }
    }

    async update(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
        input: UpdateTaskDto,
    ) {
        const project = await this.checkProjectAccess(workspaceId, projectId, userId)

        const task = await this.prisma.task.findFirst({
            where: {
                id: taskId,
                projectId,
                deletedAt: null,
            },
            select: { id: true },
        })

        if (!task) {
            throw new NotFoundException('Task not found')
        }

        let assignments: { userId: string; isMain: boolean }[] | undefined
        if (input.assignees !== undefined || input.mainAssigneeId !== undefined) {
            const current = await this.prisma.taskAssignee.findMany({
                where: { taskId },
                select: { userId: true, isMain: true },
            })
            const ids = input.assignees ?? current.map((item) => item.userId)
            const previousMain = current.find((item) => item.isMain)?.userId ?? null
            const main = input.mainAssigneeId !== undefined
                ? input.mainAssigneeId
                : previousMain && ids.includes(previousMain) ? previousMain : null
            await this.validateAssignees(workspaceId, projectId, project.visibility, ids, main)
            assignments = ids.map((userId) => ({ userId, isMain: userId === main }))
        }

        if (input.labelIds !== undefined) {
            await this.validateLabels(
                workspaceId,
                input.labelIds,
            )
        }

        const updatedTask = await this.prisma.task.update({
            where: { id: task.id },
            data: {
                title: input.title,
                description: input.description,
                status: input.status,
                priority: input.priority,
                ...(input.dueDate !== undefined ? {
                    dueDate: input.dueDate
                        ? new Date(`${input.dueDate}T00:00:00.000Z`)
                        : null,
                } : {}),
                ...(assignments !== undefined
                    ? {
                        assignees: {
                            deleteMany: {},
                            create: assignments,
                        },
                    }
                    : {}),
                ...(input.labelIds !== undefined
                    ? {
                        labels: {
                            deleteMany: {},
                            ...(input.labelIds.length > 0
                                ? {
                                    create: input.labelIds.map((labelId) => ({
                                        label: {
                                            connect: { id: labelId },
                                        },
                                    })),
                                }
                                : {}),
                        },
                    }
                    : {}),
            },
            include: {
                assignees: assigneeInclude,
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

        const { labels, ...taskData } = updatedTask

        return {
            ...taskData,
            labels: labels.map(({ label }) => label),
        }
    }

    async remove(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
    ) {
        await this.checkProjectAccess(workspaceId, projectId, userId)

        const task = await this.prisma.task.findFirst({
            where: {
                id: taskId,
                projectId,
                deletedAt: null,
            },
            select: { id: true },
        })

        if (!task) {
            throw new NotFoundException('Task not found')
        }

        return this.prisma.task.update({
            where: { id: task.id },
            data: {
                deletedAt: new Date(),
            },
        })
    }
}
