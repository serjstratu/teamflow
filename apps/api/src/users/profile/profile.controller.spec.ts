import { BadRequestException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AuthUser } from '../../auth/auth.types.js'
import { UsersService } from '../users.service.js'
import { ProfileController } from './profile.controller.js'

describe('ProfileController', () => {
    let controller: ProfileController

    const usersServiceMock = {
        updateProfile: vi.fn(),
    }

    const currentUser = {
        id: 'user-1',
        username: 'john',
        email: 'john@example.com',
        emailVerifiedAt: null,
        firstName: 'John',
        lastName: 'Doe',
        role: 'USER',
        avatar: null,
    } satisfies AuthUser

    const validBody = {
        username: 'john.doe',
        firstName: 'John',
        lastName: 'Doe',
    }

    beforeEach(() => {
        vi.clearAllMocks()

        controller = new ProfileController(
            usersServiceMock as unknown as UsersService,
        )
    })

    it('should update the current user profile', async () => {
        const updatedUser = {
            id: currentUser.id,
            ...validBody,
            email: currentUser.email,
            role: currentUser.role,
            emailVerifiedAt: null,
        }

        usersServiceMock.updateProfile.mockResolvedValue(updatedUser)

        const result = await controller.updateProfile(validBody, currentUser)

        expect(result).toEqual({ user: updatedUser })
        expect(usersServiceMock.updateProfile).toHaveBeenCalledWith(
            currentUser.id,
            validBody,
        )
    })

    it('should normalize username to lowercase', async () => {
        usersServiceMock.updateProfile.mockResolvedValue({})

        await controller.updateProfile(
            {
                ...validBody,
                username: 'John.Doe',
            },
            currentUser,
        )

        expect(usersServiceMock.updateProfile).toHaveBeenCalledWith(
            currentUser.id,
            {
                ...validBody,
                username: 'john.doe',
            },
        )
    })

    it('should reject an invalid username', async () => {
        await expect(
            controller.updateProfile(
                { ...validBody, username: 'ab' },
                currentUser,
            ),
        ).rejects.toThrow(BadRequestException)

        expect(usersServiceMock.updateProfile).not.toHaveBeenCalled()
    })

    it('should reject an empty first name', async () => {
        await expect(
            controller.updateProfile(
                { ...validBody, firstName: '   ' },
                currentUser,
            ),
        ).rejects.toThrow(BadRequestException)
    })

    it('should reject an empty last name', async () => {
        await expect(
            controller.updateProfile(
                { ...validBody, lastName: '' },
                currentUser,
            ),
        ).rejects.toThrow(BadRequestException)
    })

    it('should reject unknown fields', async () => {
        await expect(
            controller.updateProfile(
                { ...validBody, role: 'ADMIN' },
                currentUser,
            ),
        ).rejects.toThrow(BadRequestException)
    })

    it('should reject email updates', async () => {
        await expect(
            controller.updateProfile(
                { ...validBody, email: 'new@example.com' },
                currentUser,
            ),
        ).rejects.toThrow(BadRequestException)
    })

    it.each([null, [], 'profile', 123])(
        'should reject an invalid request body: %s',
        async (body) => {
            await expect(
                controller.updateProfile(body, currentUser),
            ).rejects.toThrow(BadRequestException)
        },
    )
})