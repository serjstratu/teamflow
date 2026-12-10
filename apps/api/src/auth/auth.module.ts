import { Module } from '@nestjs/common'

import { PrismaModule } from '../prisma/prisma.module.js'
import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'
import { SessionAuthProvider } from './session-auth.provider.js'

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthService, SessionAuthProvider],
})
export class AuthModule {}
