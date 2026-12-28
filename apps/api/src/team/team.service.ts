import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import { avatarSelect } from '../users/avatar/avatar-image.js'

@Injectable()
export class TeamService {
    constructor(private readonly prisma: PrismaService) {}

    async findAll(workspaceId: string, userId: string) {
        return this.getMembers(workspaceId, userId)
    }

    async findOne(workspaceId: string, viewerId: string, memberId: string) {
        const [member] = await this.getMembers(workspaceId, viewerId, memberId)

        if (!member) {
            throw new NotFoundException('Team member not found')
        }

        return member
    }

    private async getMembers(workspaceId: string, userId: string, memberId?: string) {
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

        const members = await this.prisma.workspaceMember.findMany({
            where: {
                workspaceId,
                status: 'ACTIVE',
                ...(memberId !== undefined ? { userId: memberId } : {}),
            },
            select: {
                role: true,
                user: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                        avatar: avatarSelect,
                        assignedTasks: {
                            where: {
                                task: {
                                    deletedAt: null,
                                    project: {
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
                                },
                            },
                            select: {
                                isMain: true,
                                task: {
                                    select: {
                                        id: true,
                                        title: true,
                                        status: true,
                                        priority: true,
                                        dueDate: true,
                                        createdAt: true,
                                        project: {
                                            select: {
                                                id: true,
                                                name: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            orderBy: [
                { user: { firstName: 'asc' } },
                { user: { lastName: 'asc' } },
            ],
        })

        return members.map(({ role, user }) => {
            const tasks = user.assignedTasks.map(
                ({ isMain, task }) => ({
                    ...task,
                    isMain,
                }),
            )

            const workload = {
                total: tasks.length,
                todo: tasks.filter(
                    (task) => task.status === 'TODO',
                ).length,
                inProgress: tasks.filter(
                    (task) => task.status === 'IN_PROGRESS',
                ).length,
                done: tasks.filter(
                    (task) => task.status === 'DONE',
                ).length,
            }

            return {
                user: {
                    id: user.id,
                    username: user.username,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    avatar: user.avatar,
                },
                role,
                workload: {
                    ...workload,
                    current: workload.todo + workload.inProgress,
                },
                tasks,
            }
        })
    }
}
