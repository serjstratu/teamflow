export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'

export interface TaskPerson {
  id: string
  username: string
  firstName: string
  lastName: string
}

export interface TaskAssignee {
  userId: string
  isMain: boolean
  user: TaskPerson
}

export interface Task {
  id: string
  projectId: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  createdById: string
  createdAt: string
  updatedAt: string
  assignees: TaskAssignee[]
}

export interface CreateTaskInput {
  title: string
  description?: string
  priority: TaskPriority
  dueDate?: string | null
  assignees: string[]
  mainAssigneeId: string | null
}

export interface UpdateTaskInput {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  dueDate?: string | null
  assignees?: string[]
  mainAssigneeId?: string | null
}
