import { AuthenticationModule } from '@nestjs/authentication'
import { Module } from '@nestjs/common'
import { createObserveModule } from '@nestjs/observe'

import { AppController } from './app.controller.js'
import { AppService } from './app.service.js'
import { AuthModule } from './auth/auth.module.js'
import { EmailModule } from './email/email.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { UsersModule } from './users/users.module.js'
import { WorkspacesModule } from './workspaces/workspaces.module.js'
import { ProjectsModule } from './projects/projects.module.js'
import { TasksModule } from './tasks/tasks.module.js'
import {TeamModule} from "./team/team.module.js";

export const { ObserveModule, ObserveInstrument } = createObserveModule()

@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        trustedOrigins: ['http://localhost:5173', 'http://localhost:5187'],
      },
    }),
    AuthModule,
    PrismaModule,
    UsersModule,
    EmailModule,
    WorkspacesModule,
    ProjectsModule,
    TasksModule,
    TeamModule,
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
