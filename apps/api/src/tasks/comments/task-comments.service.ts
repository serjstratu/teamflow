import {ForbiddenException, Injectable, NotFoundException} from '@nestjs/common'

import { PrismaService } from '../../prisma/prisma.service.js'
import { avatarSelect } from '../../users/avatar/avatar-image.js'
import { TasksService } from '../tasks.service.js'
import { CreateTaskCommentDto, UpdateTaskCommentDto } from "../dto/index.js";

@Injectable()
export class TaskCommentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly tasksService: TasksService,
    ) {}

    async findAll(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
    ) {
        await this.tasksService.findOne(
            workspaceId,
            projectId,
            taskId,
            userId,
        )

        return this.prisma.taskComment.findMany({
            where: { taskId },
            orderBy: { createdAt: 'asc' },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                        avatar: avatarSelect,
                    },
                },
            },
        })
    }

    async create(
        workspaceId: string,
        projectId: string,
        taskId: string,
        userId: string,
        input: CreateTaskCommentDto,
    ) {
        await this.tasksService.findOne(
            workspaceId,
            projectId,
            taskId,
            userId,
        )

        return this.prisma.taskComment.create({
            data: {
                taskId,
                userId,
                content: input.content,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                        avatar: avatarSelect,
                    },
                },
            },
        })
    }

    async update(
        workspaceId: string,
        projectId: string,
        taskId: string,
        commentId: string,
        userId: string,
        input: UpdateTaskCommentDto,
    ) {
        await this.tasksService.findOne(
            workspaceId,
            projectId,
            taskId,
            userId,
        )

        const comment = await this.prisma.taskComment.findFirst({
            where: {
                id: commentId,
                taskId,
            },
        })

        if (!comment) {
            throw new NotFoundException('Comment not found')
        }

        if (comment.userId !== userId) {
            throw new ForbiddenException(
                'You can only edit your own comments',
            )
        }

        return this.prisma.taskComment.update({
            where: { id: commentId },
            data: {
                content: input.content,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        username: true,
                        firstName: true,
                        lastName: true,
                        avatar: avatarSelect,
                    },
                },
            },
        })
    }

    async remove(
        workspaceId: string,
        projectId: string,
        taskId: string,
        commentId: string,
        userId: string,
    ) {
        await this.tasksService.findOne(
            workspaceId,
            projectId,
            taskId,
            userId,
        )

        const comment = await this.prisma.taskComment.findFirst({
            where: {
                id: commentId,
                taskId,
            },
        })

        if (!comment) {
            throw new NotFoundException('Comment not found')
        }

        if (comment.userId !== userId) {
            throw new ForbiddenException(
                'You can only delete your own comments',
            )
        }

        await this.prisma.taskComment.delete({
            where: { id: commentId },
        })

        return { success: true }
    }
}