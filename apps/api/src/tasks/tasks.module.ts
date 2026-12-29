import { Module } from '@nestjs/common'

import { TasksController } from './tasks.controller.js'
import { TasksService } from './tasks.service.js'
import {TaskCommentsService} from "./task-comments.service.js";
import {TaskCommentsController} from "./task-comments.controller.js";

@Module({
    controllers: [TasksController, TaskCommentsController],
    providers: [TasksService, TaskCommentsService],
    exports: [TasksService, TaskCommentsService],
})
export class TasksModule {}