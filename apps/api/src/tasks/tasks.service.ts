import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import type { CreateTaskDto } from './dto/create-task.dto.js'
import {UpdateTaskDto} from "./dto/update-task.dto.js";
import { PrismaService } from '../prisma/prisma.service.js'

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
            select: { id: true },
        })

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        return project
    }

    async create(
        workspaceId: string,
        projectId: string,
        userId: string,
        input: CreateTaskDto,
    ) {
        await this.checkProjectAccess(workspaceId, projectId, userId)

        return this.prisma.task.create({
            data: {
                projectId,
                title: input.title,
                description: input.description,
                priority: input.priority,
                createdById: userId,
            },
        })
    }

    async findAll(
        workspaceId: string,
        projectId: string,
        userId: string,
    ) {
        await this.checkProjectAccess(workspaceId, projectId, userId)

        return this.prisma.task.findMany({
            where: {
                projectId,
                deletedAt: null,
            },
            orderBy: {
                createdAt: 'desc',
            },
        })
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
        })

        if (!task) {
            throw new NotFoundException('Task not found')
        }

        return task
    }

    async update(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
        input: UpdateTaskDto,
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
                title: input.title,
                description: input.description,
                status: input.status,
                priority: input.priority,
            },
        })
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
