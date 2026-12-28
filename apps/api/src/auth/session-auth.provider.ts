import type { AuthUser } from './auth.types.js'

import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication'
import { Injectable } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service.js'
import { avatarSelect } from '../users/avatar/avatar-image.js'

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<AuthUser> {
  constructor(
    private readonly prisma: PrismaService,
    registry: AuthenticationRegistry,
  ) {
    super()
    registry.registerProvider(this)
  }

  async validate(session: SessionRecord): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        username: true,
        email: true,
        emailVerifiedAt: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: avatarSelect,
      },
    })
  }
}
