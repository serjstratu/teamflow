import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WorkspaceLabelsController } from './workspace-labels.controller.js'
import { WorkspaceLabelsService } from './workspace-labels.service.js'

describe('WorkspaceLabelsController', () => {
    let controller: WorkspaceLabelsController

    const workspaceLabelsService = {
        findAll: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
    }

    const user = {
        id: 'user-1',
    } as any

    const label = {
        id: 'label-1',
        workspaceId: 'workspace-1',
        name: 'Frontend',
        color: '#22AA88',
        category: 'AREA',
    }

    beforeEach(() => {
        vi.clearAllMocks()

        controller = new WorkspaceLabelsController(
            workspaceLabelsService as unknown as WorkspaceLabelsService,
        )
    })

    describe('findAll', () => {
        it('should return workspace labels', async () => {
            workspaceLabelsService.findAll.mockResolvedValue([label])

            const result = await controller.findAll('workspace-1', user)

            expect(result).toEqual({ labels: [label] })
            expect(workspaceLabelsService.findAll).toHaveBeenCalledWith(
                'workspace-1',
                'user-1',
            )
        })

        it('should return an empty array when workspace has no labels', async () => {
            workspaceLabelsService.findAll.mockResolvedValue([])

            const result = await controller.findAll('workspace-1', user)

            expect(result).toEqual({ labels: [] })
        })

        it('should propagate service errors', async () => {
            const error = new Error('Service error')
            workspaceLabelsService.findAll.mockRejectedValue(error)

            await expect(
                controller.findAll('workspace-1', user),
            ).rejects.toThrow(error)
        })
    })

    describe('create', () => {
        const body = {
            name: 'Frontend',
            color: '#22aa88',
            category: 'AREA',
        }

        it('should create a label and return it', async () => {
            workspaceLabelsService.create.mockResolvedValue(label)

            const result = await controller.create(
                'workspace-1',
                body,
                user,
            )

            expect(result).toEqual({ label })
            expect(workspaceLabelsService.create).toHaveBeenCalledWith(
                'workspace-1',
                'user-1',
                {
                    name: 'Frontend',
                    color: '#22AA88',
                    category: 'AREA',
                },
            )
        })

        it('should reject an invalid DTO', async () => {
            await expect(
                controller.create(
                    'workspace-1',
                    { name: '', color: '#22AA88', category: 'AREA' },
                    user,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(workspaceLabelsService.create).not.toHaveBeenCalled()
        })

        it('should reject an invalid color', async () => {
            await expect(
                controller.create(
                    'workspace-1',
                    { name: 'Frontend', color: 'red', category: 'AREA' },
                    user,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(workspaceLabelsService.create).not.toHaveBeenCalled()
        })

        it('should reject an invalid category', async () => {
            await expect(
                controller.create(
                    'workspace-1',
                    { name: 'Frontend', color: '#22AA88', category: 'INVALID' },
                    user,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(workspaceLabelsService.create).not.toHaveBeenCalled()
        })

        it('should propagate service errors', async () => {
            const error = new Error('Service error')
            workspaceLabelsService.create.mockRejectedValue(error)

            await expect(
                controller.create('workspace-1', body, user),
            ).rejects.toThrow(error)
        })
    })

    describe('update', () => {
        it('should update a label and return it', async () => {
            const body = {
                name: 'Backend',
                color: '#336699',
            }

            workspaceLabelsService.update.mockResolvedValue(label)

            const result = await controller.update(
                'workspace-1',
                'label-1',
                body,
                user,
            )

            expect(result).toEqual({ label })
            expect(workspaceLabelsService.update).toHaveBeenCalledWith(
                'workspace-1',
                'label-1',
                'user-1',
                {
                    name: 'Backend',
                    color: '#336699',
                },
            )
        })

        it('should allow updating only one field', async () => {
            workspaceLabelsService.update.mockResolvedValue(label)

            await controller.update(
                'workspace-1',
                'label-1',
                { name: 'Backend' },
                user,
            )

            expect(workspaceLabelsService.update).toHaveBeenCalledWith(
                'workspace-1',
                'label-1',
                'user-1',
                { name: 'Backend' },
            )
        })

        it('should reject an empty DTO', async () => {
            await expect(
                controller.update('workspace-1', 'label-1', {}, user),
            ).rejects.toThrow(BadRequestException)

            expect(workspaceLabelsService.update).not.toHaveBeenCalled()
        })

        it('should reject unknown fields', async () => {
            await expect(
                controller.update(
                    'workspace-1',
                    'label-1',
                    { description: 'Unknown' },
                    user,
                ),
            ).rejects.toThrow(BadRequestException)

            expect(workspaceLabelsService.update).not.toHaveBeenCalled()
        })

        it('should propagate service errors', async () => {
            const error = new Error('Service error')
            workspaceLabelsService.update.mockRejectedValue(error)

            await expect(
                controller.update(
                    'workspace-1',
                    'label-1',
                    { name: 'Backend' },
                    user,
                ),
            ).rejects.toThrow(error)
        })
    })

    describe('remove', () => {
        it('should remove a label', async () => {
            workspaceLabelsService.remove.mockResolvedValue({
                deleted: true,
            })

            const result = await controller.remove(
                'workspace-1',
                'label-1',
                user,
            )

            expect(result).toEqual({ deleted: true })
            expect(workspaceLabelsService.remove).toHaveBeenCalledWith(
                'workspace-1',
                'label-1',
                'user-1',
            )
        })

        it('should propagate service errors', async () => {
            const error = new Error('Service error')
            workspaceLabelsService.remove.mockRejectedValue(error)

            await expect(
                controller.remove('workspace-1', 'label-1', user),
            ).rejects.toThrow(error)
        })
    })
})
