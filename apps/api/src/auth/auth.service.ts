import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PasswordHasher } from '@nestjs/authentication'
import { PrismaService } from '../prisma/prisma.service.js'
import type { AuthUser } from './auth.types.js'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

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

    const passwordMatches = await this.passwordHasher.verify(
      password,
      account?.passwordHash,
    )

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
