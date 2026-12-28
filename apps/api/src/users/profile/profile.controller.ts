import type { AuthUser } from '../../auth/auth.types.js'

import { CurrentUser } from '@nestjs/authentication'
import {
    BadRequestException,
    Body,
    Controller,
    Patch,
} from '@nestjs/common'

import { UsersService, type UpdateProfileInput } from '../users.service.js'

const allowedFields = new Set(['username', 'firstName', 'lastName'])
const usernamePattern = /^[a-z0-9._-]{3,32}$/

function parseUpdateProfileInput(body: unknown): UpdateProfileInput {
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new BadRequestException('A profile object is required')
    }

    const candidate = body as Record<string, unknown>

    if (Object.keys(candidate).some((key) => !allowedFields.has(key))) {
        throw new BadRequestException(
            'Only username, firstName, and lastName are allowed',
        )
    }

    const username =
        typeof candidate.username === 'string'
            ? candidate.username.trim().toLowerCase()
            : ''

    const firstName =
        typeof candidate.firstName === 'string'
            ? candidate.firstName.trim()
            : ''

    const lastName =
        typeof candidate.lastName === 'string'
            ? candidate.lastName.trim()
            : ''

    if (!usernamePattern.test(username)) {
        throw new BadRequestException(
            'Username must be 3–32 lowercase letters, numbers, dots, underscores, or hyphens',
        )
    }

    if (!firstName || firstName.length > 80) {
        throw new BadRequestException(
            'First name is required (maximum 80 characters)',
        )
    }

    if (!lastName || lastName.length > 80) {
        throw new BadRequestException(
            'Last name is required (maximum 80 characters)',
        )
    }

    return { username, firstName, lastName }
}

@Controller('api/users')
export class ProfileController {
    constructor(private readonly usersService: UsersService) {}

    @Patch('me')
    async updateProfile(
        @Body() body: unknown,
        @CurrentUser() user: AuthUser,
    ) {
        const input = parseUpdateProfileInput(body)
        const updatedUser = await this.usersService.updateProfile(user.id, input)

        return { user: updatedUser }
    }
}