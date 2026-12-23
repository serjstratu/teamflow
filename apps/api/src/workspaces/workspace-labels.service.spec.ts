import {
    ConflictException,
    ForbiddenException, NotFoundException,
} from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { WorkspaceLabelsService } from './workspace-labels.service.js'

describe('WorkspaceLabelsService', () => {
    let service: WorkspaceLabelsService

    const prismaMock = {
        workspaceMember: {
            findFirst: vi.fn(),
        },
        workspaceLabel: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        },
    }

    beforeEach(() => {
        vi.clearAllMocks()

        service = new WorkspaceLabelsService(
            prismaMock as unknown as PrismaService,
        )
    })

    describe('findAll', () => {
        const workspaceId = 'workspace-1'
        const userId = 'user-1'

        it('should return workspace labels for an active member', async () => {
            const labels = [
                {
                    id: 'label-1',
                    name: 'Bug',
                    color: '#EF4444',
                    category: 'TYPE',
                    workspaceId,
                },
                {
                    id: 'label-2',
                    name: 'Frontend',
                    color: '#3B82F6',
                    category: 'AREA',
                    workspaceId,
                },
            ]

            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findMany.mockResolvedValue(labels)

            const result = await service.findAll(workspaceId, userId)

            expect(result).toEqual(labels)

            expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
                where: {
                    workspaceId,
                    userId,
                    status: 'ACTIVE',
                },
                select: { id: true },
            })

            expect(prismaMock.workspaceLabel.findMany).toHaveBeenCalledWith({
                where: { workspaceId },
                orderBy: [
                    { category: 'asc' },
                    { name: 'asc' },
                ],
            })
        })

        it('should return an empty array when workspace has no labels', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findMany.mockResolvedValue([])

            await expect(
                service.findAll(workspaceId, userId),
            ).resolves.toEqual([])
        })

        it('should throw ForbiddenException when user is not an active member', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.findAll(workspaceId, userId),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.workspaceLabel.findMany).not.toHaveBeenCalled()
        })
    })

    describe('create', () => {
        const workspaceId = 'workspace-1'
        const userId = 'owner-1'

        const input = {
            name: 'Bug',
            color: '#EF4444',
            category: 'TYPE' as const,
        }

        it('should create a label for workspace owner', async () => {
            const label = {
                id: 'label-1',
                workspaceId,
                ...input,
            }

            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findFirst.mockResolvedValue(null)
            prismaMock.workspaceLabel.create.mockResolvedValue(label)

            const result = await service.create(
                workspaceId,
                userId,
                input,
            )

            expect(result).toEqual(label)

            expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
                where: {
                    workspaceId,
                    userId,
                    status: 'ACTIVE',
                    role: { in: ['OWNER', 'ADMIN'] },
                },
                select: { id: true },
            })

            expect(prismaMock.workspaceLabel.create).toHaveBeenCalledWith({
                data: {
                    workspaceId,
                    name: input.name,
                    color: input.color,
                    category: input.category,
                },
            })
        })

        it('should allow workspace admin to create a label', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-2',
            })

            prismaMock.workspaceLabel.findFirst.mockResolvedValue(null)
            prismaMock.workspaceLabel.create.mockResolvedValue({
                id: 'label-1',
                workspaceId,
                ...input,
            })

            await expect(
                service.create(workspaceId, 'admin-1', input),
            ).resolves.toBeDefined()
        })

        it('should throw ForbiddenException when member tries to create a label', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.create(workspaceId, 'member-1', input),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.workspaceLabel.findFirst).not.toHaveBeenCalled()
            expect(prismaMock.workspaceLabel.create).not.toHaveBeenCalled()
        })

        it('should throw ConflictException when label already exists in the same category', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findFirst.mockResolvedValue({
                id: 'existing-label',
            })

            await expect(
                service.create(workspaceId, userId, input),
            ).rejects.toThrow(ConflictException)

            expect(prismaMock.workspaceLabel.create).not.toHaveBeenCalled()
        })

        it('should check duplicates within the same workspace and category', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findFirst.mockResolvedValue(null)
            prismaMock.workspaceLabel.create.mockResolvedValue({})

            await service.create(workspaceId, userId, input)

            expect(prismaMock.workspaceLabel.findFirst).toHaveBeenCalledWith({
                where: {
                    workspaceId,
                    category: input.category,
                    name: input.name,
                },
                select: { id: true },
            })
        })
    })


    describe('update', () => {
        const workspaceId = 'workspace-1'
        const labelId = 'label-1'
        const userId = 'owner-1'

        it('should update a label', async () => {
            const input = {
                name: 'Fixed Bug',
                color: '#22C55E',
            }

            const updatedLabel = {
                id: labelId,
                workspaceId,
                name: input.name,
                color: input.color,
                category: 'TYPE',
            }

            prismaMock.workspaceLabel.findFirst
                .mockResolvedValueOnce({
                    id: labelId,
                    name: 'Bug',
                    category: 'TYPE',
                })
                .mockResolvedValueOnce(null)

            prismaMock.workspaceLabel.update = vi.fn().mockResolvedValue(updatedLabel)

            prismaMock.workspaceLabel.update = vi.fn().mockResolvedValue(updatedLabel)

            const result = await service.update(
                workspaceId,
                labelId,
                userId,
                input,
            )

            expect(result).toEqual(updatedLabel)
            expect(prismaMock.workspaceLabel.update).toHaveBeenCalledWith({
                where: { id: labelId },
                data: input,
            })
        })

        it('should throw ForbiddenException when user is not an admin', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.update(workspaceId, labelId, 'member-1', {
                    name: 'Updated',
                }),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.workspaceLabel.findFirst).not.toHaveBeenCalled()
        })

        it('should throw NotFoundException when label does not exist in workspace', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })
            prismaMock.workspaceLabel.findFirst.mockResolvedValue(null)

            await expect(
                service.update(workspaceId, labelId, userId, {
                    name: 'Updated',
                }),
            ).rejects.toThrow(NotFoundException)
        })

        it('should throw ConflictException when another label has the same name and category', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })

            prismaMock.workspaceLabel.findFirst
                .mockResolvedValueOnce({ id: labelId })
                .mockResolvedValueOnce({ id: 'label-2' })

            await expect(
                service.update(workspaceId, labelId, userId, {
                    name: 'Bug',
                    category: 'TYPE',
                }),
            ).rejects.toThrow(ConflictException)

            expect(prismaMock.workspaceLabel.update).not.toHaveBeenCalled()
        })
    })

    describe('remove', () => {
        const workspaceId = 'workspace-1'
        const labelId = 'label-1'
        const userId = 'owner-1'

        it('should delete a label', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })
            prismaMock.workspaceLabel.findFirst.mockResolvedValue({
                id: labelId,
            })
            prismaMock.workspaceLabel.delete = vi.fn().mockResolvedValue({
                id: labelId,
            })

            const result = await service.remove(
                workspaceId,
                labelId,
                userId,
            )

            expect(result).toEqual({ deleted: true })

            expect(prismaMock.workspaceLabel.delete).toHaveBeenCalledWith({
                where: { id: labelId },
            })
        })

        it('should throw ForbiddenException when user is not an admin', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

            await expect(
                service.remove(workspaceId, labelId, 'member-1'),
            ).rejects.toThrow(ForbiddenException)

            expect(prismaMock.workspaceLabel.delete).not.toHaveBeenCalled()
        })

        it('should throw NotFoundException when label does not exist in workspace', async () => {
            prismaMock.workspaceMember.findFirst.mockResolvedValue({
                id: 'membership-1',
            })
            prismaMock.workspaceLabel.findFirst.mockResolvedValue(null)

            await expect(
                service.remove(workspaceId, labelId, userId),
            ).rejects.toThrow(NotFoundException)

            expect(prismaMock.workspaceLabel.delete).not.toHaveBeenCalled()
        })
    })

})
