import type { TaskPerson } from './task.types'

export interface TaskComment {
    id: string
    taskId: string
    userId: string
    content: string
    createdAt: string
    updatedAt: string
    user: TaskPerson
}

export interface CreateTaskCommentInput {
    content: string
}

export interface UpdateTaskCommentInput {
    content: string
}