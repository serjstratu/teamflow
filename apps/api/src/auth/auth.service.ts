import type { AuthUser } from './auth.types.js';

import { PasswordHasher } from '@nestjs/authentication';
import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { avatarSelect } from '../users/avatar/avatar-image.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async verifyEmail(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const now = new Date();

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
      });

      if (!verification || verification.expiresAt <= now) {
        throw new BadRequestException('Invalid or expired verification token');
      }

      const emailVerifiedAt = verification.user.emailVerifiedAt ?? now;

      if (!verification.user.emailVerifiedAt) {
        await tx.user.update({
          where: { id: verification.userId },
          data: { emailVerifiedAt },
        });
      }

      return { verified: true, emailVerifiedAt };
    });
  }

  async setPassword(token: string, password: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const now = new Date();

    const verification = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        user: {
          select: { emailVerifiedAt: true, passwordHash: true },
        },
      },
    });

    if (!verification || verification.expiresAt <= now) {
      throw new BadRequestException('Invalid or expired activation token');
    }
    if (!verification.user.emailVerifiedAt) {
      throw new ForbiddenException(
        'Verify your email before setting a password',
      );
    }
    if (verification.user.passwordHash) {
      throw new ConflictException('A password has already been set');
    }

    const passwordHash = await this.passwordHasher.hash(password);

    return this.prisma.$transaction(async (tx) => {
      const consumed = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verification.id,
          expiresAt: { gt: now },
        },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException('Invalid or expired activation token');
      }

      const updated = await tx.user.updateMany({
        where: {
          id: verification.userId,
          emailVerifiedAt: { not: null },
          passwordHash: null,
        },
        data: { passwordHash },
      });

      if (updated.count !== 1) {
        throw new ConflictException(
          'Password could not be set for this account',
        );
      }

      await tx.emailVerificationToken.deleteMany({
        where: { userId: verification.userId },
      });

      return { passwordSet: true };
    });
  }

  async verifyCredentials(
    username: string,
    password: string,
  ): Promise<AuthUser> {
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
        avatar: avatarSelect,
        passwordHash: true,
      },
    });

    if (!account) {
      throw new UnauthorizedException('Invalid username or password');
    }

    if (!account.passwordHash) {
      throw new UnauthorizedException('Invalid username or password');
    }

    const passwordMatches = await this.passwordHasher.verify(
      password,
      account.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid username or password');
    }

    if (
      account.passwordHash &&
      this.passwordHasher.needsRehash(account.passwordHash)
    ) {
      await this.prisma.user.update({
        where: { id: account.id },
        data: { passwordHash: await this.passwordHasher.hash(password) },
      });
    }

    return {
      id: account.id,
      username: account.username,
      email: account.email,
      emailVerifiedAt: account.emailVerifiedAt,
      firstName: account.firstName,
      lastName: account.lastName,
      role: account.role,
      avatar: account.avatar,
    };
  }

  async changePassword(
      userId: string,
      currentPassword: string,
      newPassword: string,
  ) {
    const account = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
      },
    })

    if (!account?.passwordHash) {
      throw new UnauthorizedException('Invalid current password')
    }

    const passwordMatches = await this.passwordHasher.verify(
        currentPassword,
        account.passwordHash,
    )

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid current password')
    }

    const samePassword = await this.passwordHasher.verify(
        newPassword,
        account.passwordHash,
    )

    if (samePassword) {
      throw new BadRequestException(
          'New password must be different from the current password',
      )
    }

    const passwordHash = await this.passwordHasher.hash(newPassword)

    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        passwordHash: account.passwordHash,
      },
      data: { passwordHash },
    })

    if (updated.count !== 1) {
      throw new ConflictException(
          'Password was changed by another request. Please try again.',
      )
    }

    return { passwordChanged: true }
  }
}
