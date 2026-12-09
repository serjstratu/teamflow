import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class WorkspacesService {
    constructor(private readonly prisma: PrismaService) {}

    async create(name: string, userId: string) {
        return this.prisma.$transaction(async (tx) => {
            const workspace = await tx.workspace.create({
                data: {
                    name,
                    ownerId: userId,
                },
            })

            await tx.workspaceMember.create({
                data: {
                    workspaceId: workspace.id,
                    userId,
                    role: 'OWNER',
                    status: 'ACTIVE',
                },
            })

            return workspace
        })
    }

    async findAll(userId: string) {
        return this.prisma.workspace.findMany({
            where: {
                members: {
                    some: {
                        userId,
                        status: 'ACTIVE',
                    },
                },
            },
            select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
                ownerId: true,
                members: {
                    where: {
                        userId,
                        status: 'ACTIVE',
                    },
                    select: {
                        role: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })
    }

    async findOne(id: string, userId: string) {
        const workspace = await this.prisma.workspace.findFirst({
            where: {
                id,
                members: {
                    some: {
                        userId,
                        status: 'ACTIVE',
                    },
                },
            },
            select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
                ownerId: true,
                owner: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                members: {
                    where: {
                        status: 'ACTIVE',
                    },
                    select: {
                        id: true,
                        role: true,
                        createdAt: true,
                        user: {
                            select: {
                                id: true,
                                username: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                    orderBy: {
                        createdAt: 'asc',
                    },
                },
            },
        })

        if (!workspace) {
            throw new NotFoundException('Workspace not found')
        }

        return workspace
    }
}
