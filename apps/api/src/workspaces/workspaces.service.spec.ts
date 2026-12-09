import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PrismaService } from '../prisma/prisma.service.js'
import {WorkspacesService} from "./workspaces.service.js";

describe('WorkspacesService', () => {
    let service: WorkspacesService

    const prismaMock = {
        $transaction: vi.fn(),
        workspace: {
            create: vi.fn(),
            findMany: vi.fn(),
            findFirst: vi.fn(),
        },
        workspaceMember: {
            create: vi.fn(),
        },
    }

    beforeEach(() => {
        vi.clearAllMocks()

        service = new WorkspacesService(
            prismaMock as unknown as PrismaService,
        )
    })

    describe('create', () => {
        it('should create a workspace and assign the user as active owner', async () => {
            const userId = 'user-1'
            const name = 'Development Team'

            const workspace = {
                id: 'workspace-1',
                name,
                ownerId: userId,
            }

            const txMock = {
                workspace: {
                    create: vi.fn().mockResolvedValue(workspace),
                },
                workspaceMember: {
                    create: vi.fn().mockResolvedValue({}),
                },
            }

            prismaMock.$transaction.mockImplementation(
                async (callback) => callback(txMock),
            )

            const result = await service.create(name, userId)

            expect(result).toEqual(workspace)

            expect(txMock.workspace.create).toHaveBeenCalledWith({
                data: {
                    name,
                    ownerId: userId,
                },
            })

            expect(txMock.workspaceMember.create).toHaveBeenCalledWith({
                data: {
                    workspaceId: workspace.id,
                    userId,
                    role: 'OWNER',
                    status: 'ACTIVE',
                },
            })
        })
    })

    describe('findAll', () => {
        it('should return only workspaces with active membership', async () => {
            const userId = 'user-1'
            const workspaces = [
                {
                    id: 'workspace-1',
                    name: 'Development Team',
                    members: [{ role: 'OWNER' }],
                },
            ]

            prismaMock.workspace.findMany.mockResolvedValue(workspaces)

            const result = await service.findAll(userId)

            expect(result).toEqual(workspaces)

            expect(prismaMock.workspace.findMany).toHaveBeenCalledWith({
                where: {
                    members: {
                        some: {
                            userId,
                            status: 'ACTIVE',
                        },
                    },
                },
                select: {
                    id: true,
                    name: true,
                    createdAt: true,
                    updatedAt: true,
                    ownerId: true,
                    members: {
                        where: {
                            userId,
                            status: 'ACTIVE',
                        },
                        select: {
                            role: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
            })
        })
    })

    describe('findOne', () => {
        it('should return a workspace for an active member', async () => {
            const workspace = {
                id: 'workspace-1',
                name: 'Development Team',
                ownerId: 'user-1',
                members: [
                    {
                        id: 'member-1',
                        role: 'OWNER',
                        user: {
                            id: 'user-1',
                            username: 'serj',
                        },
                    },
                ],
            }

            prismaMock.workspace.findFirst.mockResolvedValue(workspace)

            const result = await service.findOne('workspace-1', 'user-1')

            expect(result).toEqual(workspace)

            expect(prismaMock.workspace.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: {
                        id: 'workspace-1',
                        members: {
                            some: {
                                userId: 'user-1',
                                status: 'ACTIVE',
                            },
                        },
                    },
                }),
            )
        })

        it('should throw NotFoundException when the user has no active membership', async () => {
            prismaMock.workspace.findFirst.mockResolvedValue(null)

            await expect(
                service.findOne('workspace-1', 'user-1'),
            ).rejects.toThrow(NotFoundException)
        })

        it('should return only active workspace members', async () => {
            prismaMock.workspace.findFirst.mockResolvedValue({
                id: 'workspace-1',
                name: 'Development Team',
                members: [],
            })

            await service.findOne('workspace-1', 'user-1')

            expect(prismaMock.workspace.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    select: expect.objectContaining({
                        members: expect.objectContaining({
                            where: {
                                status: 'ACTIVE',
                            },
                        }),
                    }),
                }),
            )
        })
    })
})
