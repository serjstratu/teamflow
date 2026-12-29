import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
} from '@nestjs/common'
import type { Request } from 'express'

import type { AuthUser } from '../../auth/auth.types.js'
import { parseCreateTaskCommentDto, parseUpdateTaskCommentDto } from '../dto/index.js'
import { TaskCommentsService } from './task-comments.service.js'

@Controller([
    'api/workspaces/:id/projects/:projectId/tasks/:taskId/comments',
    'workspaces/:id/projects/:projectId/tasks/:taskId/comments',
])
export class TaskCommentsController {
    constructor(
        private readonly taskCommentsService: TaskCommentsService,
    ) {}

    @Get()
    async findAll(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        return this.taskCommentsService.findAll(
            workspaceId,
            projectId,
            taskId,
            request.user.id,
        )
    }

    @Post()
    async create(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Req() request: Request & { user: AuthUser },
        @Body() body: unknown,
    ) {
        return this.taskCommentsService.create(
            workspaceId,
            projectId,
            taskId,
            request.user.id,
            parseCreateTaskCommentDto(body),
        )
    }

    @Patch(':commentId')
    async update(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Param('commentId', ParseUUIDPipe) commentId: string,
        @Req() request: Request & { user: AuthUser },
        @Body() body: unknown,
    ) {
        return this.taskCommentsService.update(
            workspaceId,
            projectId,
            taskId,
            commentId,
            request.user.id,
            parseUpdateTaskCommentDto(body),
        )
    }

    @Delete(':commentId')
    async remove(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Param('commentId', ParseUUIDPipe) commentId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        return this.taskCommentsService.remove(
            workspaceId,
            projectId,
            taskId,
            commentId,
            request.user.id,
        )
    }
}