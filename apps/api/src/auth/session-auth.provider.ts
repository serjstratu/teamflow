import { Injectable } from '@nestjs/common'
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication'
import { PrismaService } from '../prisma/prisma.service.js'
import type { AuthUser } from './auth.types.js'

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<AuthUser> {
  constructor(
    private readonly prisma: PrismaService,
    registry: AuthenticationRegistry,
  ) {
    super()
    registry.registerProvider(this)
  }

  validate(session: SessionRecord) {
    return this.prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    })
  }
}
