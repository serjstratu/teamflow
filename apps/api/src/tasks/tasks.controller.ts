import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Req,
} from '@nestjs/common'
import type { Request } from 'express'

import { parseCreateTaskDto } from './dto/create-task.dto.js'
import { TasksService } from './tasks.service.js'
import type { AuthUser } from '../auth/auth.types.js'

@Controller('workspaces/:id/projects/:projectId/tasks')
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
}
