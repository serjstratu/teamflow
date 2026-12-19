import {
    Body,
    Controller, Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
} from '@nestjs/common'
import type { Request } from 'express'

import { parseCreateTaskDto } from './dto/create-task.dto.js'
import { parseUpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js'
import type { AuthUser } from '../auth/auth.types.js'

@Controller([
    'api/workspaces/:id/projects/:projectId/tasks',
    'workspaces/:id/projects/:projectId/tasks',
])
export class TasksController {
    constructor(private readonly tasksService: TasksService) {}

    @Post()
    async create(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Req() request: Request & { user: AuthUser },
        @Body() body: unknown,
    ) {
        return this.tasksService.create(
            workspaceId,
            projectId,
            request.user.id,
            parseCreateTaskDto(body),
        )
    }

    @Get()
    async findAll(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        return this.tasksService.findAll(
            workspaceId,
            projectId,
            request.user.id,
        )
    }

    @Get('assignees')
    async getAssignableMembers(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        const assignees = await this.tasksService.getAssignableMembers(
            workspaceId, projectId, request.user.id,
        )
        return { assignees }
    }

    @Get(':taskId')
    async findOne(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        return this.tasksService.findOne(
            workspaceId,
            projectId,
            taskId,
            request.user.id,
        )
    }

    @Patch(':taskId')
    async update(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Req() request: Request & { user: AuthUser },
        @Body() body: unknown,
    ) {
        return this.tasksService.update(
            workspaceId,
            projectId,
            taskId,
            request.user.id,
            parseUpdateTaskDto(body),
        )
    }

    @Delete(':taskId')
    async remove(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Param('taskId', ParseUUIDPipe) taskId: string,
        @Req() request: Request & { user: AuthUser },
    ) {
        return this.tasksService.remove(
            workspaceId,
            projectId,
            taskId,
            request.user.id,
        )
    }
}
