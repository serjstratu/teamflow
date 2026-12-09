import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common'
import { UsersService, type CreateUserInput } from './users.service.js'
import { PlatformAdminGuard } from './platform-admin.guard.js'

const allowedFields = new Set(['username', 'email', 'firstName', 'lastName'])
const usernamePattern = /^[a-z0-9._-]{3,32}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseCreateUserInput(body: unknown): CreateUserInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException('A user object is required')
  }

  const candidate = body as Record<string, unknown>
  if (Object.keys(candidate).some((key) => !allowedFields.has(key))) {
    throw new BadRequestException('Only username, email, firstName, and lastName are allowed')
  }

  const username = typeof candidate.username === 'string'
    ? candidate.username.trim().toLowerCase()
    : ''
  const email = typeof candidate.email === 'string'
    ? candidate.email.trim().toLowerCase()
    : ''
  const firstName = typeof candidate.firstName === 'string'
    ? candidate.firstName.trim()
    : ''
  const lastName = typeof candidate.lastName === 'string'
    ? candidate.lastName.trim()
    : ''

  if (!usernamePattern.test(username)) {
    throw new BadRequestException('Username must be 3–32 lowercase letters, numbers, dots, underscores, or hyphens')
  }
  if (email.length > 254 || !emailPattern.test(email)) {
    throw new BadRequestException('A valid email address is required')
  }
  if (!firstName || firstName.length > 80 || !lastName || lastName.length > 80) {
    throw new BadRequestException('First and last names are required (maximum 80 characters each)')
  }

  return { username, email, firstName, lastName }
}

@Controller('api/users')
@UseGuards(PlatformAdminGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() body: unknown) {
    const input = parseCreateUserInput(body)
    const { user } = await this.usersService.create(input)

    return { user }
  }
}
