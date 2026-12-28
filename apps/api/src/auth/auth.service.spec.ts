import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PasswordHasher } from '@nestjs/authentication';

import { createHash } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    emailVerificationToken: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(
      async (callback: (tx: typeof transactionMock) => Promise<unknown>) =>
        callback(transactionMock),
    ),
  } as unknown as PrismaService;

  const passwordHasher = {
    verify: vi.fn(),
    needsRehash: vi.fn(),
    hash: vi.fn(),
  } as unknown as PasswordHasher;

  const transactionMock = {
    emailVerificationToken: {
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
    },
    user: {
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();

    service = new AuthService(prisma, passwordHasher);
  });

  describe('verifyCredentials', () => {
    const account = {
      id: 'user-123',
      username: 'serj',
      email: 'serj@teamflow.local',
      emailVerifiedAt: new Date('2026-12-01'),
      firstName: 'Serj',
      lastName: 'Admin',
      role: 'ADMIN',
      passwordHash: 'hashed-password',
    };

    it('should return authenticated user when credentials are valid', async () => {
      prisma.user.findUnique.mockResolvedValue(account);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(false);

      const result = await service.verifyCredentials('serj', 'password123');

      expect(result).toEqual({
        id: account.id,
        username: account.username,
        email: account.email,
        emailVerifiedAt: account.emailVerifiedAt,
        firstName: account.firstName,
        lastName: account.lastName,
        role: account.role,
        avatar: account.avatar,
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { username: 'serj' },
        select: {
          id: true,
          username: true,
          email: true,
          emailVerifiedAt: true,
          firstName: true,
          lastName: true,
          role: true,
          avatar: { select: { id: true } },
          passwordHash: true,
        },
      });

      expect(passwordHasher.verify).toHaveBeenCalledWith(
        'password123',
        account.passwordHash,
      );

      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.verifyCredentials('unknown', 'password123'),
      ).rejects.toThrow('Invalid username or password');

      expect(passwordHasher.verify).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when password is incorrect', async () => {
      prisma.user.findUnique.mockResolvedValue(account);
      passwordHasher.verify.mockResolvedValue(false);

      await expect(
        service.verifyCredentials('serj', 'wrong-password'),
      ).rejects.toThrow('Invalid username or password');

      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should rehash password when hash needs updating', async () => {
      prisma.user.findUnique.mockResolvedValue(account);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(true);
      passwordHasher.hash.mockResolvedValue('new-hashed-password');
      prisma.user.update.mockResolvedValue({});

      await service.verifyCredentials('serj', 'password123');

      expect(passwordHasher.hash).toHaveBeenCalledWith('password123');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: account.id },
        data: { passwordHash: 'new-hashed-password' },
      });
    });

    it('should not rehash password when hash is up to date', async () => {
      prisma.user.findUnique.mockResolvedValue(account);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(false);

      await service.verifyCredentials('serj', 'password123');

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    const token = 'valid-verification-token';
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const userId = 'user-123';

    const createVerification = (emailVerifiedAt: Date | null = null) => ({
      id: 'verification-123',
      userId,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        emailVerifiedAt,
      },
    });

    it('should verify email successfully', async () => {
      transactionMock.emailVerificationToken.findUnique.mockResolvedValue(
        createVerification(),
      );

      transactionMock.user.update.mockResolvedValue({});

      const result = await service.verifyEmail(token);

      expect(result.verified).toBe(true);
      expect(result.emailVerifiedAt).toBeInstanceOf(Date);

      expect(
        transactionMock.emailVerificationToken.findUnique,
      ).toHaveBeenCalledWith({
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

      expect(transactionMock.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { emailVerifiedAt: result.emailVerifiedAt },
      });

      expect(
        transactionMock.emailVerificationToken.deleteMany,
      ).not.toHaveBeenCalled();
    });

    it('should preserve existing email verification date', async () => {
      const existingDate = new Date('2026-12-01T10:00:00.000Z');

      transactionMock.emailVerificationToken.findUnique.mockResolvedValue(
        createVerification(existingDate),
      );

      const result = await service.verifyEmail(token);

      expect(result).toEqual({
        verified: true,
        emailVerifiedAt: existingDate,
      });

      expect(transactionMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when token does not exist', async () => {
      transactionMock.emailVerificationToken.findUnique.mockResolvedValue(null);

      await expect(service.verifyEmail(token)).rejects.toThrow(
        'Invalid or expired verification token',
      );

      expect(
        transactionMock.emailVerificationToken.deleteMany,
      ).not.toHaveBeenCalled();

      expect(transactionMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when token has expired', async () => {
      transactionMock.emailVerificationToken.findUnique.mockResolvedValue({
        ...createVerification(),
        expiresAt: new Date(Date.now() - 60_000),
      });

      await expect(service.verifyEmail(token)).rejects.toThrow(
        'Invalid or expired verification token',
      );

      expect(
        transactionMock.emailVerificationToken.deleteMany,
      ).not.toHaveBeenCalled();

      expect(transactionMock.user.update).not.toHaveBeenCalled();
    });

    it('should execute operations inside a Prisma transaction', async () => {
      transactionMock.emailVerificationToken.findUnique.mockResolvedValue(
        createVerification(),
      );

      await service.verifyEmail(token);

      expect(prisma.$transaction).toHaveBeenCalledOnce();
    });
  });

  describe('setPassword', () => {
    const token = 'a'.repeat(43);
    const activation = {
      id: 'verification-123',
      userId: 'user-123',
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        emailVerifiedAt: new Date(),
        passwordHash: null,
      },
    };

    it('sets a password for a verified account that has no password yet', async () => {
      prisma.emailVerificationToken.findUnique.mockResolvedValue(activation);
      transactionMock.emailVerificationToken.deleteMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 0 });
      transactionMock.user.updateMany.mockResolvedValue({ count: 1 });
      passwordHasher.hash.mockResolvedValue('new-password-hash');

      await expect(
        service.setPassword(token, 'a-strong-password'),
      ).resolves.toEqual({
        passwordSet: true,
      });

      expect(passwordHasher.hash).toHaveBeenCalledWith('a-strong-password');
      expect(transactionMock.user.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'user-123',
          emailVerifiedAt: { not: null },
          passwordHash: null,
        },
        data: { passwordHash: 'new-password-hash' },
      });
    });

    it('rejects setting a password before email is verified', async () => {
      prisma.emailVerificationToken.findUnique.mockResolvedValue({
        ...activation,
        user: { ...activation.user, emailVerifiedAt: null },
      });

      await expect(
        service.setPassword(token, 'a-strong-password'),
      ).rejects.toThrow('Verify your email before setting a password');
      expect(passwordHasher.hash).not.toHaveBeenCalled();
    });

    it('rejects replacing an existing password through activation', async () => {
      prisma.emailVerificationToken.findUnique.mockResolvedValue({
        ...activation,
        user: { ...activation.user, passwordHash: 'existing-password-hash' },
      });

      await expect(
        service.setPassword(token, 'a-strong-password'),
      ).rejects.toThrow('A password has already been set');
      expect(passwordHasher.hash).not.toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    const userId = 'user-123'
    const currentPassword = 'current-password'
    const newPassword = 'new-password-123'
    const currentPasswordHash = 'current-password-hash'
    const newPasswordHash = 'new-password-hash'

    const account = {
      id: userId,
      passwordHash: currentPasswordHash,
    }

    it('should change password successfully', async () => {
      prisma.user.findUnique.mockResolvedValue(account)

      passwordHasher.verify
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(false)

      passwordHasher.hash.mockResolvedValue(newPasswordHash)
      prisma.user.updateMany.mockResolvedValue({ count: 1 })

      const result = await service.changePassword(
          userId,
          currentPassword,
          newPassword,
      )

      expect(result).toEqual({ passwordChanged: true })

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: {
          id: true,
          passwordHash: true,
        },
      })

      expect(passwordHasher.verify).toHaveBeenNthCalledWith(
          1,
          currentPassword,
          currentPasswordHash,
      )

      expect(passwordHasher.verify).toHaveBeenNthCalledWith(
          2,
          newPassword,
          currentPasswordHash,
      )

      expect(passwordHasher.hash).toHaveBeenCalledWith(newPassword)

      expect(prisma.user.updateMany).toHaveBeenCalledWith({
        where: {
          id: userId,
          passwordHash: currentPasswordHash,
        },
        data: {
          passwordHash: newPasswordHash,
        },
      })
    })

    it('should throw UnauthorizedException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null)

      await expect(
          service.changePassword(userId, currentPassword, newPassword),
      ).rejects.toThrow('Invalid current password')

      expect(passwordHasher.verify).not.toHaveBeenCalled()
      expect(passwordHasher.hash).not.toHaveBeenCalled()
      expect(prisma.user.updateMany).not.toHaveBeenCalled()
    })

    it('should throw UnauthorizedException when user has no password hash', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: userId,
        passwordHash: null,
      })

      await expect(
          service.changePassword(userId, currentPassword, newPassword),
      ).rejects.toThrow('Invalid current password')

      expect(passwordHasher.verify).not.toHaveBeenCalled()
      expect(passwordHasher.hash).not.toHaveBeenCalled()
    })

    it('should throw UnauthorizedException when current password is incorrect', async () => {
      prisma.user.findUnique.mockResolvedValue(account)
      passwordHasher.verify.mockResolvedValueOnce(false)

      await expect(
          service.changePassword(userId, 'wrong-password', newPassword),
      ).rejects.toThrow('Invalid current password')

      expect(passwordHasher.verify).toHaveBeenCalledOnce()
      expect(passwordHasher.hash).not.toHaveBeenCalled()
      expect(prisma.user.updateMany).not.toHaveBeenCalled()
    })

    it('should throw BadRequestException when new password is the same as current password', async () => {
      prisma.user.findUnique.mockResolvedValue(account)

      passwordHasher.verify
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(true)

      await expect(
          service.changePassword(userId, currentPassword, currentPassword),
      ).rejects.toThrow(
          'New password must be different from the current password',
      )

      expect(passwordHasher.hash).not.toHaveBeenCalled()
      expect(prisma.user.updateMany).not.toHaveBeenCalled()
    })

    it('should throw ConflictException when password was changed concurrently', async () => {
      prisma.user.findUnique.mockResolvedValue(account)

      passwordHasher.verify
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(false)

      passwordHasher.hash.mockResolvedValue(newPasswordHash)
      prisma.user.updateMany.mockResolvedValue({ count: 0 })

      await expect(
          service.changePassword(userId, currentPassword, newPassword),
      ).rejects.toThrow(
          'Password was changed by another request. Please try again.',
      )

      expect(prisma.user.updateMany).toHaveBeenCalledOnce()
    })

    it('should propagate Prisma errors', async () => {
      const databaseError = new Error('Database connection failed')

      prisma.user.findUnique.mockRejectedValue(databaseError)

      await expect(
          service.changePassword(userId, currentPassword, newPassword),
      ).rejects.toThrow(databaseError)

      expect(passwordHasher.verify).not.toHaveBeenCalled()
    })

    it('should propagate password hashing errors', async () => {
      prisma.user.findUnique.mockResolvedValue(account)

      passwordHasher.verify
          .mockResolvedValueOnce(true)
          .mockResolvedValueOnce(false)

      const hashingError = new Error('Hashing failed')
      passwordHasher.hash.mockRejectedValue(hashingError)

      await expect(
          service.changePassword(userId, currentPassword, newPassword),
      ).rejects.toThrow(hashingError)

      expect(prisma.user.updateMany).not.toHaveBeenCalled()
    })
  })
});
