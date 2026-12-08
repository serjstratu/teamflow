import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Param,
    Post,
} from '@nestjs/common'
import { CurrentUser } from '@nestjs/authentication'

import type { AuthUser } from '../auth/auth.types.js'
import { WorkspacesService } from './workspaces.service.js'

interface CreateWorkspaceBody {
    name: string
}

function isCreateWorkspaceBody(
    body: unknown,
): body is CreateWorkspaceBody {
    if (typeof body !== 'object' || body === null) {
        return false
    }

    const candidate = body as Record<string, unknown>

    return (
        typeof candidate.name === 'string' &&
        candidate.name.trim().length > 0 &&
        candidate.name.trim().length <= 100
    )
}

@Controller('api/workspaces')
export class WorkspacesController {
    constructor(
        private readonly workspacesService: WorkspacesService,
    ) {}


    @Get(':id')
    async findOne(
        @Param('id') id: string,
        @CurrentUser() user: AuthUser,
    ) {
        const workspace = await this.workspacesService.findOne(
            id,
            user.id,
        )

        return { workspace }
    }


    @Get()
    async findAll(@CurrentUser() user: AuthUser) {
        const workspaces = await this.workspacesService.findAll(
            user.id,
        )

        return { workspaces }
    }

    @Post()
    async create(
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        if (!isCreateWorkspaceBody(body)) {
            throw new BadRequestException(
                'Workspace name is required (maximum 100 characters)',
            )
        }

        const workspace = await this.workspacesService.create(
            body.name.trim(),
            user.id,
        )

        return { workspace }
    }
}
