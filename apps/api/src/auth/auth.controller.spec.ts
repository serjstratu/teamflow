import {
    BadRequestException,
    UnauthorizedException,
} from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SignInService } from '@nestjs/authentication'

import type { AuthUser } from './auth.types.js'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'

describe('AuthController', () => {
    let controller: AuthController

    const authServiceMock = {
        verifyEmail: vi.fn(),
        setPassword: vi.fn(),
        verifyCredentials: vi.fn(),
        changePassword: vi.fn(),
    }

    const signInServiceMock = {
        signIn: vi.fn(),
        signOut: vi.fn(),
    }

    const validToken = 'a'.repeat(43)

    const validUser = {
        id: 'user-1',
        username: 'john.doe',
    } as AuthUser

    const validLoginBody = {
        username: 'john.doe',
        password: 'Password123!',
    }

    const validChangePasswordBody = {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
    }

    beforeEach(() => {
        vi.resetAllMocks()

        controller = new AuthController(
            authServiceMock as unknown as AuthService,
            signInServiceMock as unknown as SignInService,
        )
    })

    describe('verifyEmail', () => {
        it('should verify email and return the result', async () => {
            const result = { emailVerified: true }
            authServiceMock.verifyEmail.mockResolvedValue(result)

            await expect(
                controller.verifyEmail({ token: validToken }),
            ).resolves.toEqual(result)

            expect(authServiceMock.verifyEmail).toHaveBeenCalledOnce()
            expect(authServiceMock.verifyEmail).toHaveBeenCalledWith(validToken)
        })

        it.each([
            null,
            [],
            'token',
            123,
            {},
            { token: '' },
            { token: 'short-token' },
            { token: 'a'.repeat(42) },
            { token: 'a'.repeat(44) },
            { token: 'a'.repeat(42) + '!' },
        ])('should reject an invalid body: %s', async (body) => {

            expect(() => controller.verifyEmail(body)).toThrow(BadRequestException)
            expect(authServiceMock.verifyEmail).not.toHaveBeenCalled()
        })
    })

    describe('setPassword', () => {
        const validBody = {
            token: validToken,
            password: 'Password123!',
        }

        it('should set password and return the result', async () => {
            const result = { passwordSet: true }
            authServiceMock.setPassword.mockResolvedValue(result)

            await expect(controller.setPassword(validBody)).resolves.toEqual(result)

            expect(authServiceMock.setPassword).toHaveBeenCalledOnce()
            expect(authServiceMock.setPassword).toHaveBeenCalledWith(
                validToken,
                validBody.password,
            )
        })

        it.each([
            null,
            [],
            'body',
            123,
            {},
            { token: validToken },
            { password: 'Password123!' },
            { token: 'invalid', password: 'Password123!' },
            { token: validToken, password: 'short' },
            { token: validToken, password: 'a'.repeat(1025) },
            { ...validBody, extra: 'value' },
        ])('should reject an invalid body: %s', (body) => {
            expect(() => controller.setPassword(body)).toThrow(
                BadRequestException,
            )

            expect(authServiceMock.setPassword).not.toHaveBeenCalled()
        })
    })

    describe('login', () => {
        it('should verify credentials, sign in and return the user', async () => {
            authServiceMock.verifyCredentials.mockResolvedValue(validUser)
            signInServiceMock.signIn.mockResolvedValue(undefined)

            const result = await controller.login(validLoginBody)

            expect(result).toEqual({ user: validUser })

            expect(authServiceMock.verifyCredentials).toHaveBeenCalledOnce()
            expect(authServiceMock.verifyCredentials).toHaveBeenCalledWith(
                validLoginBody.username,
                validLoginBody.password,
            )

            expect(signInServiceMock.signIn).toHaveBeenCalledOnce()
            expect(signInServiceMock.signIn).toHaveBeenCalledWith(
                validUser.id,
                { method: 'password' },
            )
        })

        it('should trim username before verifying credentials', async () => {
            authServiceMock.verifyCredentials.mockResolvedValue(validUser)

            await controller.login({
                username: '  john.doe  ',
                password: validLoginBody.password,
            })

            expect(authServiceMock.verifyCredentials).toHaveBeenCalledWith(
                'john.doe',
                validLoginBody.password,
            )
        })

        it.each([
            null,
            [],
            'body',
            123,
            {},
            { username: '', password: 'Password123!' },
            { username: '   ', password: 'Password123!' },
            { username: 'a'.repeat(65), password: 'Password123!' },
            { username: 'john.doe', password: '' },
            { username: 'john.doe', password: 'a'.repeat(4097) },
            { username: 'john.doe' },
            { password: 'Password123!' },
        ])('should reject an invalid body: %s', async (body) => {
            await expect(controller.login(body)).rejects.toThrow(
                BadRequestException,
            )

            expect(authServiceMock.verifyCredentials).not.toHaveBeenCalled()
            expect(signInServiceMock.signIn).not.toHaveBeenCalled()
        })

        it('should not sign in when credential verification fails', async () => {
            authServiceMock.verifyCredentials.mockRejectedValue(
                new UnauthorizedException(),
            )

            await expect(controller.login(validLoginBody)).rejects.toThrow(
                UnauthorizedException,
            )

            expect(signInServiceMock.signIn).not.toHaveBeenCalled()
        })
    })

    describe('currentUser', () => {
        it('should return the current user', () => {
            expect(controller.currentUser(validUser)).toEqual({
                user: validUser,
            })
        })
    })

    describe('logout', () => {
        it('should sign out successfully', async () => {
            signInServiceMock.signOut.mockResolvedValue(true)

            await expect(controller.logout()).resolves.toBeUndefined()

            expect(signInServiceMock.signOut).toHaveBeenCalledOnce()
        })

        it('should throw UnauthorizedException when sign out fails', async () => {
            signInServiceMock.signOut.mockResolvedValue(false)

            await expect(controller.logout()).rejects.toThrow(
                UnauthorizedException,
            )

            expect(signInServiceMock.signOut).toHaveBeenCalledOnce()
        })
    })

    describe('changePassword', () => {
        it('should change password and return the result', async () => {
            const result = { passwordChanged: true }
            authServiceMock.changePassword.mockResolvedValue(result)

            await expect(
                controller.changePassword(validChangePasswordBody, validUser),
            ).resolves.toEqual(result)

            expect(authServiceMock.changePassword).toHaveBeenCalledOnce()
            expect(authServiceMock.changePassword).toHaveBeenCalledWith(
                validUser.id,
                validChangePasswordBody.currentPassword,
                validChangePasswordBody.newPassword,
            )
        })

        it.each([
            null,
            [],
            'body',
            123,
            {},
            { currentPassword: '', newPassword: 'NewPassword123!' },
            { currentPassword: 'OldPassword123!', newPassword: 'short' },
            {
                currentPassword: 'a'.repeat(4097),
                newPassword: 'NewPassword123!',
            },
            {
                currentPassword: 'OldPassword123!',
                newPassword: 'a'.repeat(1025),
            },
            { ...validChangePasswordBody, extra: 'value' },
        ])('should reject an invalid body: %s', async (body) => {
            expect(() =>
                controller.changePassword(body, validUser),
            ).toThrow(BadRequestException)

            expect(authServiceMock.changePassword).not.toHaveBeenCalled()
        })
    })
})