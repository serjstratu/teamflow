import {
    BadRequestException, ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import type { CreateProjectDto } from './dto/create-project.dto.js'
import type { UpdateProjectDto } from './dto/update-project.dto.js'

@Injectable()
export class ProjectsService {
    constructor(private readonly prisma: PrismaService) {}

    async create(
        workspaceId: string,
        userId: string,
        input: CreateProjectDto,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: {
                    in: ['OWNER', 'ADMIN'],
                },
            },
            select: {
                id: true,
            },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You cannot create projects in this workspace',
            )
        }

        return this.prisma.$transaction(async (tx) => {
            const project = await tx.project.create({
                data: {
                    workspaceId,
                    name: input.name,
                    description: input.description,
                    visibility: input.visibility,
                    createdById: userId,
                },
            })

            if (input.visibility === 'RESTRICTED') {
                await tx.projectMember.create({
                    data: {
                        projectId: project.id,
                        userId,
                    },
                })
            }

            return project
        })
    }

    async findAll(workspaceId: string, userId: string) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
            },
            select: {
                id: true,
            },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You do not have access to this workspace',
            )
        }

        return this.prisma.project.findMany({
            where: {
                workspaceId,
                OR: [
                    {
                        visibility: 'WORKSPACE',
                    },
                    {
                        visibility: 'RESTRICTED',
                        members: {
                            some: {
                                userId,
                            },
                        },
                    },
                ],
            },
            orderBy: {
                createdAt: 'desc',
            },
        })
    }

    async findOne(workspaceId: string, projectId: string, userId: string) {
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

    async update(
        workspaceId: string,
        projectId: string,
        userId: string,
        input: UpdateProjectDto,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: { in: ['OWNER', 'ADMIN'] },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You cannot update projects in this workspace',
            )
        }

        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                workspaceId,
            },
            select: { id: true },
        })

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        return this.prisma.project.update({
            where: { id: projectId },
            data: input,
        })
    }

    async findMembers(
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
            },
            select: { id: true },
        })

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        return this.prisma.projectMember.findMany({
            where: { projectId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: { createdAt: 'asc' },
        })
    }

    async addMember(
        workspaceId: string,
        projectId: string,
        userId: string,
        targetUserId: string,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: {
                    in: ['OWNER', 'ADMIN'],
                },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You do not have permission to manage project members',
            )
        }

        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                workspaceId,
            },
            select: {
                id: true,
                visibility: true,
            },
        })

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        if (project.visibility !== 'RESTRICTED') {
            throw new BadRequestException(
                'Members can only be added to RESTRICTED projects',
            )
        }

        const targetMembership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId: targetUserId,
                status: 'ACTIVE',
            },
            select: { id: true },
        })

        if (!targetMembership) {
            throw new BadRequestException(
                'User is not an active member of this workspace',
            )
        }

        const existingMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                userId: targetUserId,
            },
            select: {
                id: true,
            },
        })

        if (existingMember) {
            throw new ConflictException(
                'User is already a member of this project',
            )
        }

        return this.prisma.projectMember.create({
            data: {
                projectId,
                userId: targetUserId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        })
    }

    async removeMember(
        workspaceId: string,
        projectId: string,
        userId: string,
        targetUserId: string,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: {
                    in: ['OWNER', 'ADMIN'],
                },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You do not have permission to manage project members',
            )
        }

        const project = await this.prisma.project.findFirst({
            where: {
                id: projectId,
                workspaceId,
            },
            select: {
                id: true,
                visibility: true,
            },
        })

        if (!project) {
            throw new NotFoundException('Project not found')
        }

        if (project.visibility !== 'RESTRICTED') {
            throw new BadRequestException(
                'Members can only be removed from RESTRICTED projects',
            )
        }

        const existingMember = await this.prisma.projectMember.findFirst({
            where: {
                projectId,
                userId: targetUserId,
            },
            select: { id: true },
        })

        if (!existingMember) {
            throw new NotFoundException(
                'User is not a member of this project',
            )
        }

        return this.prisma.projectMember.delete({
            where: {
                projectId_userId: {
                    projectId,
                    userId: targetUserId,
                },
            },
        })
    }

}
