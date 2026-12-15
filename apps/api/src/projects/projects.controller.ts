import type { AuthUser } from '../auth/auth.types.js'

import { CurrentUser } from '@nestjs/authentication'
import { Body, Controller, Get, Delete, Param, Post, Patch } from '@nestjs/common'
import { parseCreateProjectDto } from './dto/create-project.dto.js'

import {
    ProjectsService
} from './projects.service.js'

import {
    parseUpdateProjectDto,
} from './dto/update-project.dto.js'
import { parseAddProjectMemberDto } from './dto/add-project-member.dto.js'
import type { User } from '../generated/prisma/client.js'

@Controller('api/workspaces')
export class ProjectsController {
    constructor(private readonly projectsService: ProjectsService) {}

    @Post(':id/projects')
    async create(
        @Param('id') id: string,
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        const input = parseCreateProjectDto(body)

        const project = await this.projectsService.create(
            id,
            user.id,
            input,
        )

        return { project }
    }

    @Get(':id/projects')
    async findAll(
        @Param('id') id: string,
        @CurrentUser() user: AuthUser,
    ) {
        const projects = await this.projectsService.findAll(id, user.id)

        return { projects }
    }

    @Get(':id/projects/:projectId')
    async findOne(
        @Param('id') id: string,
        @Param('projectId') projectId: string,
        @CurrentUser() user: AuthUser,
    ) {
        const project = await this.projectsService.findOne(
            id,
            projectId,
            user.id,
        )

        return { project }
    }

    @Patch(':id/projects/:projectId')
    async update(
        @Param('id') id: string,
        @Param('projectId') projectId: string,
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        const input = parseUpdateProjectDto(body)

        const project = await this.projectsService.update(
            id,
            projectId,
            user.id,
            input,
        )

        return { project }
    }

    @Get(':projectId/members')
    async findMembers(
        @Param('id') workspaceId: string,
        @Param('projectId') projectId: string,
        @CurrentUser() user: User,
    ) {
        const members = await this.projectsService.findMembers(
            workspaceId,
            projectId,
            user.id,
        )

        return { members }
    }

    @Post(':projectId/members')
    async addMember(
        @Param('id') workspaceId: string,
        @Param('projectId') projectId: string,
        @CurrentUser() user: User,
        @Body() body: unknown,
    ) {
        const dto = parseAddProjectMemberDto(body)

        const member = await this.projectsService.addMember(
            workspaceId,
            projectId,
            user.id,
            dto.userId,
        )

        return { member }
    }

    @Delete(':projectId/members/:userId')
    async removeMember(
        @Param('id') workspaceId: string,
        @Param('projectId') projectId: string,
        @Param('userId') targetUserId: string,
        @CurrentUser() user: AuthUser,
    ) {
        const member = await this.projectsService.removeMember(
            workspaceId,
            projectId,
            user.id,
            targetUserId,
        )

        return { member }
    }

}
