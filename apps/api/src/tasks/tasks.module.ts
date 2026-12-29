import { Module } from '@nestjs/common'

import { TasksController } from './tasks.controller.js'
import { TasksService } from './tasks.service.js'
import { TaskCommentsService } from "./comments/task-comments.service.js";
import { TaskCommentsController } from "./comments/task-comments.controller.js";

@Module({
    controllers: [TasksController, TaskCommentsController],
    providers: [TasksService, TaskCommentsService],
    exports: [TasksService, TaskCommentsService],
})
export class TasksModule {}