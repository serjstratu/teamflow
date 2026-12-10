import type { AuthUser } from '../auth/auth.types.js'

import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'

interface AuthenticatedRequest {
  user?: AuthUser
}

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()

    if (request.user?.role !== 'ADMIN') {
      throw new ForbiddenException('Platform administrator access required')
    }

    return true
  }
}
