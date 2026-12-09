import { ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PrismaService } from '../prisma/prisma.service.js'
import { UsersService } from './users.service.js'

describe('UsersService', () => {
    let service: UsersService

    const prismaMock = {
        $transaction: vi.fn(),
    }
    const emailServiceMock = {
        sendVerificationEmail: vi.fn().mockResolvedValue(undefined),
    }

    const input = {
        username: 'john',
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
    }

    beforeEach(() => {
        vi.clearAllMocks()

        service = new UsersService(
            prismaMock as unknown as PrismaService,
            emailServiceMock as never,
        )
    })

    describe('create', () => {
        it('should create a user and verification token in a transaction', async () => {
            const user = {
                id: 'user-1',
                ...input,
                role: 'USER',
                emailVerifiedAt: null,
                createdAt: new Date(),
            }

            const txMock = {
                user: {
                    create: vi.fn().mockResolvedValue(user),
                },
                emailVerificationToken: {
                    create: vi.fn().mockResolvedValue({}),
                },
            }

            prismaMock.$transaction.mockImplementation(
                async (callback) => callback(txMock),
            )

            const result = await service.create(input)

            expect(result.user).toEqual(user)
            expect(result.verificationToken).toBeTruthy()

            expect(txMock.user.create).toHaveBeenCalledWith({
                data: {
                    ...input,
                    passwordHash: null,
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    firstName: true,
                    lastName: true,
                    role: true,
                    emailVerifiedAt: true,
                    createdAt: true,
                },
            })

            expect(txMock.emailVerificationToken.create).toHaveBeenCalledOnce()
            expect(emailServiceMock.sendVerificationEmail).toHaveBeenCalledWith(
                user.email,
                user.firstName,
                result.verificationToken,
            )
        })

        it('should store only the hash of the verification token', async () => {
            const txMock = {
                user: {
                    create: vi.fn().mockResolvedValue({
                        id: 'user-1',
                        ...input,
                    }),
                },
                emailVerificationToken: {
                    create: vi.fn().mockResolvedValue({}),
                },
            }

            prismaMock.$transaction.mockImplementation(
                async (callback) => callback(txMock),
            )

            const result = await service.create(input)

            const tokenData =
                txMock.emailVerificationToken.create.mock.calls[0][0].data

            expect(tokenData.tokenHash).not.toBe(result.verificationToken)
            expect(tokenData.tokenHash).toMatch(/^[a-f0-9]{64}$/)
            expect(tokenData.userId).toBe('user-1')
        })

        it('should set token expiration to 24 hours', async () => {
            const now = Date.now()

            vi.spyOn(Date, 'now').mockReturnValue(now)

            const txMock = {
                user: {
                    create: vi.fn().mockResolvedValue({
                        id: 'user-1',
                        ...input,
                    }),
                },
                emailVerificationToken: {
                    create: vi.fn().mockResolvedValue({}),
                },
            }

            prismaMock.$transaction.mockImplementation(
                async (callback) => callback(txMock),
            )

            await service.create(input)

            const tokenData =
                txMock.emailVerificationToken.create.mock.calls[0][0].data

            expect(tokenData.expiresAt).toEqual(
                new Date(now + 24 * 60 * 60 * 1000),
            )

            vi.restoreAllMocks()
        })

        it('should throw ConflictException for duplicate username or email', async () => {
            prismaMock.$transaction.mockRejectedValue({
                code: 'P2002',
            })

            await expect(service.create(input)).rejects.toThrow(
                ConflictException,
            )
        })

        it('should propagate unexpected database errors', async () => {
            const error = new Error('Database unavailable')

            prismaMock.$transaction.mockRejectedValue(error)

            await expect(service.create(input)).rejects.toThrow(error)
        })

        it('should not return the verification token hash', async () => {
            const txMock = {
                user: {
                    create: vi.fn().mockResolvedValue({
                        id: 'user-1',
                        ...input,
                    }),
                },
                emailVerificationToken: {
                    create: vi.fn().mockResolvedValue({}),
                },
            }

            prismaMock.$transaction.mockImplementation(
                async (callback) => callback(txMock),
            )

            const result = await service.create(input)

            expect(result.user).not.toHaveProperty('passwordHash')
            expect(result.user).not.toHaveProperty('emailVerificationTokens')
        })
    })
})
