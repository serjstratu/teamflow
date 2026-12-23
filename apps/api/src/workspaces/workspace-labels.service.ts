import {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import type { CreateWorkspaceLabelDto } from './dto/create-workspace-label.dto.js'
import type { UpdateWorkspaceLabelDto } from './dto/update-workspace-label.dto.js'

@Injectable()
export class WorkspaceLabelsService {
    constructor(private readonly prisma: PrismaService) {}

    async findAll(workspaceId: string, userId: string) {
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

        return this.prisma.workspaceLabel.findMany({
            where: { workspaceId },
            orderBy: [
                { category: 'asc' },
                { name: 'asc' },
            ],
        })
    }

    async create(
        workspaceId: string,
        userId: string,
        input: CreateWorkspaceLabelDto,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: { in: ['OWNER', 'ADMIN'] },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You cannot create labels in this workspace',
            )
        }

        const existingLabel = await this.prisma.workspaceLabel.findFirst({
            where: {
                workspaceId,
                category: input.category,
                name: input.name,
            },
            select: { id: true },
        })

        if (existingLabel) {
            throw new ConflictException(
                'A label with this name already exists in this category',
            )
        }

        return this.prisma.workspaceLabel.create({
            data: {
                workspaceId,
                name: input.name,
                color: input.color,
                category: input.category,
            },
        })
    }

    async update(
        workspaceId: string,
        labelId: string,
        userId: string,
        input: UpdateWorkspaceLabelDto,
    ) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: { in: ['OWNER', 'ADMIN'] },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You cannot update labels in this workspace',
            )
        }

        const label = await this.prisma.workspaceLabel.findFirst({
            where: {
                id: labelId,
                workspaceId,
            },
            select: {
                id: true,
                name: true,
                category: true,
            },
        })

        if (!label) {
            throw new NotFoundException('Label not found')
        }

        if (input.name !== undefined || input.category !== undefined) {
            const nextName = input.name ?? label.name
            const nextCategory = input.category ?? label.category

            const existingLabel = await this.prisma.workspaceLabel.findFirst({
                where: {
                    workspaceId,
                    category: nextCategory,
                    name: nextName,
                    NOT: { id: labelId },
                },
                select: { id: true },
            })

            if (existingLabel) {
                throw new ConflictException(
                    'A label with this name already exists in this category',
                )
            }
        }

        return this.prisma.workspaceLabel.update({
            where: { id: labelId },
            data: input,
        })
    }

    async remove(workspaceId: string, labelId: string, userId: string) {
        const membership = await this.prisma.workspaceMember.findFirst({
            where: {
                workspaceId,
                userId,
                status: 'ACTIVE',
                role: { in: ['OWNER', 'ADMIN'] },
            },
            select: { id: true },
        })

        if (!membership) {
            throw new ForbiddenException(
                'You cannot delete labels in this workspace',
            )
        }

        const label = await this.prisma.workspaceLabel.findFirst({
            where: {
                id: labelId,
                workspaceId,
            },
            select: { id: true },
        })

        if (!label) {
            throw new NotFoundException('Label not found')
        }

        await this.prisma.workspaceLabel.delete({
            where: { id: labelId },
        })

        return { deleted: true }
    }
}
