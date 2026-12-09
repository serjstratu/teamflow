import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module.js'
import { UsersService } from './users.service.js'
import { EmailModule } from '../email/email.module.js'
import { UsersController } from './users.controller.js'
import { PlatformAdminGuard } from './platform-admin.guard.js'

@Module({
    imports: [PrismaModule, EmailModule],
    controllers: [UsersController],
    providers: [UsersService, PlatformAdminGuard],
    exports: [UsersService],
})
export class UsersModule {}
