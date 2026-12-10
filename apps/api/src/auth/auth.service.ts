import type { AuthUser } from './auth.types.js'

import { PasswordHasher } from '@nestjs/authentication'
import { createHash } from 'node:crypto'
import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async verifyEmail(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const now = new Date()

    return this.prisma.$transaction(async (tx) => {
      const verification = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          user: {
            select: { emailVerifiedAt: true },
          },
        },
      })

      if (!verification || verification.expiresAt <= now) {
        throw new BadRequestException('Invalid or expired verification token')
      }

      const consumed = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verification.id,
          expiresAt: { gt: now },
        },
      })

      if (consumed.count !== 1) {
        throw new BadRequestException('Invalid or expired verification token')
      }

      const emailVerifiedAt = verification.user.emailVerifiedAt ?? now

      if (!verification.user.emailVerifiedAt) {
        await tx.user.update({
          where: { id: verification.userId },
          data: { emailVerifiedAt },
        })
      }

      await tx.emailVerificationToken.deleteMany({
        where: { userId: verification.userId },
      })

      return { verified: true, emailVerifiedAt }
    })
  }

  async verifyCredentials(username: string, password: string): Promise<AuthUser> {
    const account = await this.prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        email: true,
        emailVerifiedAt: true,
        firstName: true,
        lastName: true,
        role: true,
        passwordHash: true,
      },
    })

    const passwordMatches = await this.passwordHasher.verify(password, account?.passwordHash)

    if (!account || !passwordMatches) {
      throw new UnauthorizedException('Invalid username or password')
    }

    if (account.passwordHash && this.passwordHasher.needsRehash(account.passwordHash)) {
      await this.prisma.user.update({
        where: { id: account.id },
        data: { passwordHash: await this.passwordHasher.hash(password) },
      })
    }

    return {
      id: account.id,
      username: account.username,
      email: account.email,
      emailVerifiedAt: account.emailVerifiedAt,
      firstName: account.firstName,
      lastName: account.lastName,
      role: account.role,
    }
  }
}
