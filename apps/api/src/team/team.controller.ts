import { CurrentUser } from '@nestjs/authentication'
import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
} from '@nestjs/common'

import type { AuthUser } from '../auth/auth.types.js'
import { TeamService } from './team.service.js'

@Controller('api/workspaces/:id/team')
export class TeamController {
    constructor(private readonly teamService: TeamService) {}

    @Get()
    async findAll(
        @Param('id', ParseUUIDPipe) workspaceId: string,
        @CurrentUser() user: AuthUser,
    ) {
        const team = await this.teamService.findAll(
            workspaceId,
            user.id,
        )

        return { team }
    }
}