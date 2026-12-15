import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PrismaService } from '../prisma/prisma.service.js'
import { ProjectsService } from './projects.service.js'

describe('ProjectsService', () => {
  let service: ProjectsService

  const prismaMock = {
    $transaction: vi.fn(),
    workspaceMember: {
      findFirst: vi.fn(),
    },
    project: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    projectMember: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()

    service = new ProjectsService(prismaMock as unknown as PrismaService)
  })

  describe('create', () => {
    const workspaceId = 'workspace-1'
    const userId = 'user-1'

    const input = {
      name: 'Website Redesign',
      description: 'Redesign of company website',
      visibility: 'WORKSPACE' as const,
    }

    const project = {
      id: 'project-1',
      workspaceId,
      name: input.name,
      description: input.description,
      visibility: 'WORKSPACE',
      status: 'ACTIVE',
      createdById: userId,
    }

    const createTransactionMock = () => {
      const txMock = {
        project: {
          create: vi.fn().mockResolvedValue(project),
        },
        projectMember: {
          create: vi.fn().mockResolvedValue({}),
        },
      }

      prismaMock.$transaction.mockImplementation(
        async (callback: (tx: typeof txMock) => Promise<unknown>) =>
          callback(txMock),
      )

      return txMock
    }

    it('should create a WORKSPACE project for an OWNER', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      const txMock = createTransactionMock()

      const result = await service.create(workspaceId, userId, input)

      expect(result).toEqual(project)

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
        where: {
          workspaceId,
          userId,
          status: 'ACTIVE',
          role: {
            in: ['OWNER', 'ADMIN'],
          },
        },
        select: {
          id: true,
        },
      })

      expect(txMock.project.create).toHaveBeenCalledWith({
        data: {
          workspaceId,
          name: input.name,
          description: input.description,
          visibility: 'WORKSPACE',
          createdById: userId,
        },
      })

      expect(txMock.projectMember.create).not.toHaveBeenCalled()
    })

    it('should create a RESTRICTED project and add the creator as a member', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      const txMock = createTransactionMock()

      const restrictedInput = {
        ...input,
        visibility: 'RESTRICTED' as const,
      }

      await service.create(workspaceId, userId, restrictedInput)

      expect(txMock.project.create).toHaveBeenCalledWith({
        data: {
          workspaceId,
          name: input.name,
          description: input.description,
          visibility: 'RESTRICTED',
          createdById: userId,
        },
      })

      expect(txMock.projectMember.create).toHaveBeenCalledWith({
        data: {
          projectId: project.id,
          userId,
        },
      })
    })

    it('should allow an ADMIN to create a project', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-2',
      })

      createTransactionMock()

      await expect(
        service.create(workspaceId, 'admin-1', input),
      ).resolves.toEqual(project)
    })

    it('should reject project creation by a MEMBER', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(service.create(workspaceId, userId, input)).rejects.toThrow(
        ForbiddenException,
      )

      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })

    it('should reject project creation by a SUSPENDED member', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(service.create(workspaceId, userId, input)).rejects.toThrow(
        ForbiddenException,
      )

      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })

    it('should reject project creation by a non-member', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(service.create(workspaceId, userId, input)).rejects.toThrow(
        ForbiddenException,
      )

      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    })
  })

  describe('findAll', () => {
    const workspaceId = 'workspace-1'
    const userId = 'user-1'

    it('should return accessible projects ordered by creation date', async () => {
      const projects = [
        {
          id: 'project-1',
          name: 'Website Redesign',
          visibility: 'WORKSPACE',
        },
        {
          id: 'project-2',
          name: 'Internal Project',
          visibility: 'RESTRICTED',
        },
      ]

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findMany.mockResolvedValue(projects)

      const result = await service.findAll(workspaceId, userId)

      expect(result).toEqual(projects)

      expect(prismaMock.project.findMany).toHaveBeenCalledWith({
        where: {
          workspaceId,
          OR: [
            {
              visibility: 'WORKSPACE',
            },
            {
              visibility: 'RESTRICTED',
              members: {
                some: {
                  userId,
                },
              },
            },
          ],
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('should reject users without active workspace membership', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(service.findAll(workspaceId, userId)).rejects.toThrow(
        ForbiddenException,
      )

      expect(prismaMock.project.findMany).not.toHaveBeenCalled()
    })

    it('should allow an active MEMBER to retrieve accessible projects', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-2',
      })

      prismaMock.project.findMany.mockResolvedValue([])

      await expect(service.findAll(workspaceId, userId)).resolves.toEqual([])

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
        where: {
          workspaceId,
          userId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
        },
      })
    })
  })

  describe('findOne', () => {
    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const userId = 'user-1'

    it('should return a WORKSPACE project for an active workspace member', async () => {
      const project = { id: projectId }

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(project)

      await expect(
        service.findOne(workspaceId, projectId, userId),
      ).resolves.toEqual(project)

      expect(prismaMock.project.findFirst).toHaveBeenCalledWith({
        where: {
          id: projectId,
          workspaceId,
          OR: [
            { visibility: 'WORKSPACE' },
            {
              visibility: 'RESTRICTED',
              members: { some: { userId } },
            },
          ],
        },
        select: { id: true },
      })
    })

    it('should return a RESTRICTED project when the user is a project member', async () => {
      const project = { id: projectId }

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(project)

      await expect(
        service.findOne(workspaceId, projectId, userId),
      ).resolves.toEqual(project)

      expect(prismaMock.project.findFirst).toHaveBeenCalledWith({
        where: {
          id: projectId,
          workspaceId,
          OR: [
            { visibility: 'WORKSPACE' },
            {
              visibility: 'RESTRICTED',
              members: { some: { userId } },
            },
          ],
        },
        select: { id: true },
      })
    })

    it('should throw ForbiddenException when the user is not an active workspace member', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(
        service.findOne(workspaceId, projectId, userId),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
    })

    it('should throw NotFoundException when the project does not exist or is inaccessible', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(null)

      await expect(
        service.findOne(workspaceId, projectId, userId),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('update', () => {
    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const userId = 'user-1'

    const input = { name: 'Updated project' }

    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('should allow OWNER to update a project', async () => {
      const project = { id: projectId }

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })
      prismaMock.project.findFirst.mockResolvedValue(project)
      prismaMock.project.update.mockResolvedValue({
        ...project,
        ...input,
      })

      await expect(
        service.update(workspaceId, projectId, userId, input),
      ).resolves.toEqual({
        ...project,
        ...input,
      })

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledWith({
        where: {
          workspaceId,
          userId,
          status: 'ACTIVE',
          role: { in: ['OWNER', 'ADMIN'] },
        },
        select: { id: true },
      })
    })

    it('should reject MEMBER and SUSPENDED users', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(
        service.update(workspaceId, projectId, userId, input),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
      expect(prismaMock.project.update).not.toHaveBeenCalled()
    })

    it('should throw NotFoundException when project does not exist in workspace', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })
      prismaMock.project.findFirst.mockResolvedValue(null)

      await expect(
        service.update(workspaceId, projectId, userId, input),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.project.update).not.toHaveBeenCalled()
    })
  })

  describe('findMembers', () => {
    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const userId = 'user-1'

    it('should return project members for an active workspace member', async () => {
      const members = [
        {
          id: 'project-member-1',
          projectId,
          userId: 'user-2',
          user: {
            id: 'user-2',
            email: 'user@example.com',
            firstName: 'John',
            lastName: 'Doe',
          },
        },
      ]

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
      })

      prismaMock.projectMember.findMany.mockResolvedValue(members)

      await expect(
        service.findMembers(workspaceId, projectId, userId),
      ).resolves.toEqual(members)

      expect(prismaMock.project.findFirst).toHaveBeenCalledWith({
        where: {
          id: projectId,
          workspaceId,
        },
        select: { id: true },
      })

      expect(prismaMock.projectMember.findMany).toHaveBeenCalledWith({
        where: { projectId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      })
    })

    it('should return members for an existing project when the user belongs to the workspace', async () => {
      const members = [
        {
          id: 'project-member-1',
          projectId,
          userId,
          user: {
            id: userId,
            email: 'user@example.com',
            firstName: 'John',
            lastName: 'Doe',
          },
        },
      ]

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
      })

      prismaMock.projectMember.findMany.mockResolvedValue(members)

      await expect(
        service.findMembers(workspaceId, projectId, userId),
      ).resolves.toEqual(members)

      expect(prismaMock.project.findFirst).toHaveBeenCalledWith({
        where: {
          id: projectId,
          workspaceId,
        },
        select: { id: true },
      })
    })

    it('should throw NotFoundException when the project does not exist', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(null)

      await expect(
        service.findMembers(workspaceId, projectId, userId),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.projectMember.findMany).not.toHaveBeenCalled()
    })

    it('should reject users without active workspace membership', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(
        service.findMembers(workspaceId, projectId, userId),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
      expect(prismaMock.projectMember.findMany).not.toHaveBeenCalled()
    })
  })

  describe('addMember', () => {
    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const userId = 'admin-1'
    const targetUserId = 'user-2'

    it('should add an active workspace member to a RESTRICTED project', async () => {
      const projectMember = {
        id: 'project-member-1',
        projectId,
        userId: targetUserId,
        user: {
          id: targetUserId,
          email: 'user@example.com',
          firstName: 'John',
          lastName: 'Doe',
        },
      }

      prismaMock.workspaceMember.findFirst
        .mockResolvedValueOnce({ id: 'admin-membership-1' })
        .mockResolvedValueOnce({ id: 'target-membership-1' })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'RESTRICTED',
      })

      prismaMock.projectMember.create.mockResolvedValue(projectMember)

      await expect(
        service.addMember(workspaceId, projectId, userId, targetUserId),
      ).resolves.toEqual(projectMember)

      expect(prismaMock.projectMember.create).toHaveBeenCalledWith({
        data: {
          projectId,
          userId: targetUserId,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      })
      expect(prismaMock.workspaceMember.findFirst).toHaveBeenNthCalledWith(2, {
        where: {
          workspaceId,
          userId: targetUserId,
          status: 'ACTIVE',
        },
        select: { id: true },
      })
    })

    it('should throw ForbiddenException when caller is not an active OWNER or ADMIN', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(
        service.addMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
      expect(prismaMock.projectMember.create).not.toHaveBeenCalled()
    })

    it('should throw NotFoundException when project does not exist in workspace', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'admin-membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(null)

      await expect(
        service.addMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledTimes(1)
      expect(prismaMock.projectMember.create).not.toHaveBeenCalled()
    })

    it('should throw BadRequestException when project visibility is WORKSPACE', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'admin-membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'WORKSPACE',
      })

      await expect(
        service.addMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(BadRequestException)

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledTimes(1)
      expect(prismaMock.projectMember.create).not.toHaveBeenCalled()
    })

    it('should throw BadRequestException when target user is not an active workspace member', async () => {
      prismaMock.workspaceMember.findFirst
        .mockResolvedValueOnce({ id: 'admin-membership-1' })
        .mockResolvedValueOnce(null)

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'RESTRICTED',
      })

      await expect(
        service.addMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(BadRequestException)

      expect(prismaMock.workspaceMember.findFirst).toHaveBeenCalledTimes(2)
      expect(prismaMock.projectMember.create).not.toHaveBeenCalled()
    })

    it('should throw ConflictException when user is already a project member', async () => {
      prismaMock.workspaceMember.findFirst
          .mockResolvedValueOnce({ id: 'admin-membership-1' })
          .mockResolvedValueOnce({ id: 'target-membership-1' })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'RESTRICTED',
      })

      prismaMock.projectMember.findFirst.mockResolvedValue({
        id: 'existing-project-member-1',
      })

      await expect(
          service.addMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(ConflictException)

      expect(prismaMock.projectMember.create).not.toHaveBeenCalled()
    })
  })

  describe('removeMember', () => {
    const workspaceId = 'workspace-1'
    const projectId = 'project-1'
    const userId = 'admin-1'
    const targetUserId = 'user-2'

    it('should remove a project member', async () => {
      const deletedMember = {
        id: 'project-member-1',
        projectId,
        userId: targetUserId,
      }

      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'admin-membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'RESTRICTED',
      })

      prismaMock.projectMember.findFirst.mockResolvedValue({
        id: 'project-member-1',
      })

      prismaMock.projectMember.delete.mockResolvedValue(deletedMember)

      const result = await service.removeMember(
          workspaceId,
          projectId,
          userId,
          targetUserId,
      )

      expect(result).toEqual(deletedMember)

      expect(prismaMock.projectMember.delete).toHaveBeenCalledWith({
        where: {
          projectId_userId: {
            projectId,
            userId: targetUserId,
          },
        },
      })
    })

    it('should throw ForbiddenException when caller is not OWNER or ADMIN', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue(null)

      await expect(
          service.removeMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(ForbiddenException)

      expect(prismaMock.project.findFirst).not.toHaveBeenCalled()
      expect(prismaMock.projectMember.delete).not.toHaveBeenCalled()
    })

    it('should throw NotFoundException when project does not exist', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'admin-membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue(null)

      await expect(
          service.removeMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.projectMember.delete).not.toHaveBeenCalled()
    })

    it('should throw NotFoundException when target user is not a project member', async () => {
      prismaMock.workspaceMember.findFirst.mockResolvedValue({
        id: 'admin-membership-1',
      })

      prismaMock.project.findFirst.mockResolvedValue({
        id: projectId,
        visibility: 'RESTRICTED',
      })

      prismaMock.projectMember.findFirst.mockResolvedValue(null)

      await expect(
          service.removeMember(workspaceId, projectId, userId, targetUserId),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.projectMember.delete).not.toHaveBeenCalled()
    })
  })
})
