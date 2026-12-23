import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { WorkspacesService } from './workspaces.service.js'

describe('WorkspacesService', () => {
  let service: WorkspacesService

  const prismaMock = {
    $transaction: vi.fn(),
    workspace: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    workspaceMember: {
      create: vi.fn(),
    },
  }

  const emailServiceMock = {
    sendWorkspaceInvitationEmail: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new WorkspacesService(
      prismaMock as unknown as PrismaService,
      emailServiceMock as never,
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

      prismaMock.$transaction.mockImplementation(async (callback) =>
        callback(txMock),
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
          _count: {
            select: {
              members: { where: { status: 'ACTIVE' } },
              projects: true,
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

      await expect(service.findOne('workspace-1', 'user-1')).rejects.toThrow(
        NotFoundException,
      )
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

  describe('inviteMember', () => {
    const input = {
      username: 'alex.user',
      email: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'User',
    }

    it('adds an existing account by email without creating another user', async () => {
      prismaMock.workspace.findFirst.mockResolvedValue({ id: 'workspace-1', name: 'Development Team' })
      const txMock = {
        user: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'user-2', email: input.email, firstName: input.firstName, passwordHash: 'present',
          }),
          create: vi.fn(),
        },
        workspaceMember: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({}),
        },
      }
      prismaMock.$transaction.mockImplementation(async (callback) => callback(txMock))
      emailServiceMock.sendWorkspaceInvitationEmail.mockResolvedValue(undefined)
      await expect(service.inviteMember('workspace-1', 'owner-1', { email: input.email }))
        .resolves.toEqual({ invited: true, workspaceId: 'workspace-1' })
      expect(txMock.user.findUnique).toHaveBeenCalledWith({ where: { email: input.email } })
      expect(txMock.user.create).not.toHaveBeenCalled()
      expect(txMock.workspaceMember.create).toHaveBeenCalledWith({
        data: { workspaceId: 'workspace-1', userId: 'user-2', role: 'MEMBER', status: 'ACTIVE' },
      })
      expect(emailServiceMock.sendWorkspaceInvitationEmail)
        .toHaveBeenCalledWith(input.email, input.firstName, 'Development Team', undefined)
    })

    it('does not create a user when the existing email is unknown', async () => {
      prismaMock.workspace.findFirst.mockResolvedValue({ id: 'workspace-1', name: 'Development Team' })
      const txMock = { user: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() } }
      prismaMock.$transaction.mockImplementation(async (callback) => callback(txMock))
      await expect(service.inviteMember('workspace-1', 'owner-1', { email: input.email }))
        .rejects.toThrow(NotFoundException)
      expect(txMock.user.create).not.toHaveBeenCalled()
    })

    it('creates an account, workspace membership, and activation email for a new user', async () => {
      prismaMock.workspace.findFirst.mockResolvedValue({
        id: 'workspace-1',
        name: 'Development Team',
      })

      const invitee = {
        id: 'user-2',
        email: input.email,
        firstName: input.firstName,
        passwordHash: null,
      }
      const txMock = {
        user: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue(invitee),
        },
        workspaceMember: {
          findUnique: vi.fn().mockResolvedValue(null),
          create: vi.fn().mockResolvedValue({}),
        },
        emailVerificationToken: {
          deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
          create: vi.fn().mockResolvedValue({}),
        },
      }
      prismaMock.$transaction.mockImplementation(async (callback) =>
        callback(txMock),
      )
      emailServiceMock.sendWorkspaceInvitationEmail.mockResolvedValue(undefined)

      await expect(
        service.inviteMember('workspace-1', 'owner-1', input),
      ).resolves.toEqual({
        invited: true,
        workspaceId: 'workspace-1',
      })

      expect(txMock.workspaceMember.create).toHaveBeenCalledWith({
        data: {
          workspaceId: 'workspace-1',
          userId: invitee.id,
          role: 'MEMBER',
          status: 'ACTIVE',
        },
      })
      expect(
        emailServiceMock.sendWorkspaceInvitationEmail,
      ).toHaveBeenCalledWith(
        input.email,
        input.firstName,
        'Development Team',
        expect.any(String),
      )
    })

    it('rejects invitations from users without an active workspace admin role', async () => {
      prismaMock.workspace.findFirst.mockResolvedValue(null)

      await expect(
        service.inviteMember('workspace-1', 'member-1', input),
      ).rejects.toThrow(ForbiddenException)
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })
  })

  describe('remove', () => {
    const workspaceId = 'workspace-1'
    const ownerId = 'owner-1'

    it('should delete a workspace when requested by its owner', async () => {
      prismaMock.workspace.findUnique.mockResolvedValue({
        id: workspaceId,
        ownerId,
      })
      prismaMock.workspace.delete.mockResolvedValue({
        id: workspaceId,
      })

      const result = await service.remove(workspaceId, ownerId)

      expect(result).toEqual({ deleted: true })

      expect(prismaMock.workspace.findUnique).toHaveBeenCalledWith({
        where: { id: workspaceId },
        select: {
          id: true,
          ownerId: true,
        },
      })

      expect(prismaMock.workspace.delete).toHaveBeenCalledWith({
        where: { id: workspaceId },
      })
    })

    it('should throw NotFoundException when the workspace does not exist', async () => {
      prismaMock.workspace.findUnique.mockResolvedValue(null)

      await expect(
          service.remove(workspaceId, ownerId),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.workspace.delete).not.toHaveBeenCalled()
    })

    it('should throw ForbiddenException when requested by an admin', async () => {
      prismaMock.workspace.findUnique.mockResolvedValue({
        id: workspaceId,
        ownerId,
      })

      await expect(
          service.remove(workspaceId, 'admin-1'),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.workspace.delete).not.toHaveBeenCalled()
    })

    it('should throw ForbiddenException when requested by a member', async () => {
      prismaMock.workspace.findUnique.mockResolvedValue({
        id: workspaceId,
        ownerId,
      })

      await expect(
          service.remove(workspaceId, 'member-1'),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.workspace.delete).not.toHaveBeenCalled()
    })
  })
})
