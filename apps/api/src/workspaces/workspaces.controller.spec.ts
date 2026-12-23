import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AuthUser } from '../auth/auth.types.js'
import { WorkspacesController } from './workspaces.controller.js'
import { WorkspacesService } from './workspaces.service.js'

describe('WorkspacesController', () => {
  let controller: WorkspacesController

  const workspacesServiceMock = {
    findOne: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    inviteMember: vi.fn(),
    remove: vi.fn(),
  }

  const currentUser = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    emailVerifiedAt: null,
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER',
  } satisfies AuthUser

  const invitee = {
    username: 'jane.doe',
    email: 'jane@example.com',
    firstName: 'Jane',
    lastName: 'Doe',
  }

  beforeEach(() => {
    vi.resetAllMocks()
    controller = new WorkspacesController(workspacesServiceMock as unknown as WorkspacesService)
  })

  it('should return a workspace by id', async () => {
    const workspace = { id: 'workspace-1', name: 'Team' }
    workspacesServiceMock.findOne.mockResolvedValue(workspace)

    expect(await controller.findOne(workspace.id, currentUser)).toEqual({ workspace })
    expect(workspacesServiceMock.findOne).toHaveBeenCalledWith(workspace.id, currentUser.id)
  })

  it('should return the current user workspaces', async () => {
    const workspaces = [{ id: 'workspace-1', name: 'Team' }]
    workspacesServiceMock.findAll.mockResolvedValue(workspaces)

    expect(await controller.findAll(currentUser)).toEqual({ workspaces })
    expect(workspacesServiceMock.findAll).toHaveBeenCalledWith(currentUser.id)
  })

  it('should create a workspace with a trimmed name', async () => {
    const workspace = { id: 'workspace-1', name: 'Team' }
    workspacesServiceMock.create.mockResolvedValue(workspace)

    expect(await controller.create({ name: ' Team ' }, currentUser)).toEqual({ workspace })
    expect(workspacesServiceMock.create).toHaveBeenCalledWith('Team', currentUser.id)
  })

  it.each([null, {}, { name: '' }, { name: '   ' }, { name: 123 }, { name: 'a'.repeat(101) }])(
    'should reject an invalid workspace body: %s',
    async (body) => {
      await expect(controller.create(body, currentUser)).rejects.toThrow(BadRequestException)
      expect(workspacesServiceMock.create).not.toHaveBeenCalled()
    },
  )

  it('should invite a new member with normalized details', async () => {
    const result = { invited: true, workspaceId: 'workspace-1' }
    workspacesServiceMock.inviteMember.mockResolvedValue(result)

    expect(await controller.inviteMember('workspace-1', {
      username: ' Jane.Doe ', email: ' Jane@Example.com ', firstName: ' Jane ', lastName: ' Doe ',
    }, currentUser)).toEqual(result)
    expect(workspacesServiceMock.inviteMember).toHaveBeenCalledWith('workspace-1', currentUser.id, invitee)
  })

  it('should invite an existing member by normalized email', async () => {
    const result = { invited: true, workspaceId: 'workspace-1' }
    workspacesServiceMock.inviteMember.mockResolvedValue(result)

    expect(await controller.inviteMember('workspace-1', { email: ' Jane@Example.com ' }, currentUser)).toEqual(result)
    expect(workspacesServiceMock.inviteMember).toHaveBeenCalledWith('workspace-1', currentUser.id, { email: invitee.email })
  })

  it.each([
    null, [], 'invite', { email: 'invalid' },
    { ...invitee, username: 'ab' }, { ...invitee, email: 'invalid' },
    { ...invitee, firstName: '' }, { ...invitee, lastName: 'a'.repeat(81) },
    { ...invitee, extra: 'value' },
  ])('should reject invalid invitation details: %s', async (body) => {
    await expect(controller.inviteMember('workspace-1', body, currentUser)).rejects.toThrow(BadRequestException)
    expect(workspacesServiceMock.inviteMember).not.toHaveBeenCalled()
  })

  it('should delete a workspace', async () => {
    const result = { deleted: true }
    workspacesServiceMock.remove.mockResolvedValue(result)

    expect(await controller.remove('workspace-1', currentUser)).toEqual(result)

    expect(workspacesServiceMock.remove).toHaveBeenCalledWith(
        'workspace-1',
        currentUser.id,
    )
  })
})
