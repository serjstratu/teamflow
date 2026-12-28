import { ConflictException, Injectable } from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'

import { EmailService } from '../email/email.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { avatarSelect } from './avatar/avatar-image.js'

export interface CreateUserInput {
  username: string
  email: string
  firstName: string
  lastName: string
}

export interface UpdateProfileInput {
  username: string
  firstName: string
  lastName: string
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  async create(input: CreateUserInput) {
    const token = randomBytes(32).toString('base64url')

    const tokenHash = createHash('sha256').update(token).digest('hex')

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            username: input.username,
            email: input.email,
            firstName: input.firstName,
            lastName: input.lastName,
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

        await tx.emailVerificationToken.create({
          data: {
            tokenHash,
            userId: createdUser.id,
            expiresAt,
          },
        })

        return createdUser
      })

      await this.emailService.sendVerificationEmail(user.email, user.firstName, token)

      return {
        user,
        verificationToken: token,
      }
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Username or email already exists')
      }

      throw error
    }
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    try {
      return await this.prisma.user.update({
        where: { id: userId },
        data: {
          username: input.username,
          firstName: input.firstName,
          lastName: input.lastName,
        },
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          emailVerifiedAt: true,
          avatar: avatarSelect,
        },
      })
    } catch (error) {
      if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 'P2002'
      ) {
        throw new ConflictException('Username already exists')
      }

      throw error
    }
  }
}
