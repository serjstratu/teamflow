import { Module } from '@nestjs/common'

import { EmailModule } from '../email/email.module.js'
import { PrismaModule } from '../prisma/prisma.module.js'
import { WorkspacesController } from './workspaces.controller.js'
import { WorkspacesService } from './workspaces.service.js'
import { WorkspaceLabelsService } from "./workspace-labels.service.js";
import {WorkspaceLabelsController} from "./workspace-labels.controller.js";

@Module({
  imports: [PrismaModule, EmailModule],
  controllers: [
    WorkspacesController,
    WorkspaceLabelsController,
  ],
  providers: [WorkspacesService, WorkspaceLabelsService],
})
export class WorkspacesModule {}
