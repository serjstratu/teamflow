import { Module } from '@nestjs/common'

import { EmailModule } from '../email/email.module.js'
import { PrismaModule } from '../prisma/prisma.module.js'
import { AvatarsController } from './avatar/avatars.controller.js'
import { AvatarsService } from './avatar/avatars.service.js'
import { PlatformAdminGuard } from './platform-admin.guard.js'
import { UsersController } from './users.controller.js'
import { UsersService } from './users.service.js'

import { ProfileController } from './profile/profile.controller.js'

@Module({
  imports: [PrismaModule, EmailModule],
  controllers: [UsersController, ProfileController, AvatarsController],
  providers: [UsersService, AvatarsService, PlatformAdminGuard],
  exports: [UsersService],
})
export class UsersModule {}
