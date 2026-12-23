import type { AuthUser } from '../auth/auth.types.js'

import { CurrentUser } from '@nestjs/authentication'
import {
  BadRequestException,
  Body,
  Controller, Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common'

import { WorkspacesService } from './workspaces.service.js'

interface CreateWorkspaceBody {
  name: string
}

interface InviteWorkspaceMemberBody {
  username: string
  email: string
  firstName: string
  lastName: string
}

interface InviteExistingWorkspaceMemberBody {
  email: string
}

const usernamePattern = /^[a-z0-9._-]{3,32}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isCreateWorkspaceBody(body: unknown): body is CreateWorkspaceBody {
  if (typeof body !== 'object' || body === null) {
    return false
  }

  const candidate = body as Record<string, unknown>

  return (
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    candidate.name.trim().length <= 100
  )
}

function parseInviteWorkspaceMemberBody(
  body: unknown,
): InviteWorkspaceMemberBody | InviteExistingWorkspaceMemberBody {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException('An invitee object is required')
  }

  const candidate = body as Record<string, unknown>
  if (Object.keys(candidate).length === 1 && 'email' in candidate) {
    const email = typeof candidate.email === 'string' ? candidate.email.trim().toLowerCase() : ''
    if (email.length > 254 || !emailPattern.test(email)) {
      throw new BadRequestException('A valid email address is required')
    }
    return { email }
  }
  if (
    Object.keys(candidate).some(
      (key) => !['username', 'email', 'firstName', 'lastName'].includes(key),
    )
  ) {
    throw new BadRequestException(
      'Only username, email, firstName, and lastName are allowed',
    )
  }

  const username =
    typeof candidate.username === 'string'
      ? candidate.username.trim().toLowerCase()
      : ''
  const email =
    typeof candidate.email === 'string'
      ? candidate.email.trim().toLowerCase()
      : ''
  const firstName =
    typeof candidate.firstName === 'string' ? candidate.firstName.trim() : ''
  const lastName =
    typeof candidate.lastName === 'string' ? candidate.lastName.trim() : ''

  if (!usernamePattern.test(username)) {
    throw new BadRequestException(
      'Username must be 3–32 lowercase letters, numbers, dots, underscores, or hyphens',
    )
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    throw new BadRequestException('A valid email address is required')
  }
  if (
    !firstName ||
    firstName.length > 80 ||
    !lastName ||
    lastName.length > 80
  ) {
    throw new BadRequestException(
      'First and last names are required (maximum 80 characters each)',
    )
  }

  return { username, email, firstName, lastName }
}

@Controller('api/workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const workspace = await this.workspacesService.findOne(id, user.id)

    return { workspace }
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser) {
    const workspaces = await this.workspacesService.findAll(user.id)

    return { workspaces }
  }

  @Post()
  async create(@Body() body: unknown, @CurrentUser() user: AuthUser) {
    if (!isCreateWorkspaceBody(body)) {
      throw new BadRequestException(
        'Workspace name is required (maximum 100 characters)',
      )
    }

    const workspace = await this.workspacesService.create(
      body.name.trim(),
      user.id,
    )

    return { workspace }
  }

  @Post(':id/invitations')
  async inviteMember(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
  ) {
    const input = parseInviteWorkspaceMemberBody(body)
    return this.workspacesService.inviteMember(id, user.id, input)
  }

  @Delete(':id')
  async remove(
      @Param('id') id: string,
      @CurrentUser() user: AuthUser,
  ) {
    await this.workspacesService.remove(id, user.id)

    return { deleted: true }
  }
}
