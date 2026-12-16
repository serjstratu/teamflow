import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import type { CreateTaskDto } from './dto/create-task.dto.js'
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
}
