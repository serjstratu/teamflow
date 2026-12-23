
import type { AuthUser } from '../auth/auth.types.js'

import { CurrentUser } from '@nestjs/authentication'
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
} from '@nestjs/common'

import { parseCreateWorkspaceLabelDto } from './dto/create-workspace-label.dto.js'
import { parseUpdateWorkspaceLabelDto } from './dto/update-workspace-label.dto.js'
import { WorkspaceLabelsService } from './workspace-labels.service.js'

@Controller('api/workspaces')
export class WorkspaceLabelsController {
    constructor(
        private readonly workspaceLabelsService: WorkspaceLabelsService,
    ) {}

    @Get(':id/labels')
    async findAll(
        @Param('id') workspaceId: string,
        @CurrentUser() user: AuthUser,
    ) {
        const labels = await this.workspaceLabelsService.findAll(
            workspaceId,
            user.id,
        )

        return { labels }
    }

    @Post(':id/labels')
    async create(
        @Param('id') workspaceId: string,
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        const input = parseCreateWorkspaceLabelDto(body)

        const label = await this.workspaceLabelsService.create(
            workspaceId,
            user.id,
            input,
        )

        return { label }
    }

    @Patch(':id/labels/:labelId')
    async update(
        @Param('id') workspaceId: string,
        @Param('labelId') labelId: string,
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        const input = parseUpdateWorkspaceLabelDto(body)

        const label = await this.workspaceLabelsService.update(
            workspaceId,
            labelId,
            user.id,
            input,
        )

        return { label }
    }

    @Delete(':id/labels/:labelId')
    async remove(
        @Param('id') workspaceId: string,
        @Param('labelId') labelId: string,
        @CurrentUser() user: AuthUser,
    ) {
        return this.workspaceLabelsService.remove(
            workspaceId,
            labelId,
            user.id,
        )
    }
}
