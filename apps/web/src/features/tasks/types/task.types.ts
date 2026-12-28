export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'
export type LabelCategory = 'TYPE' | 'AREA' | 'DISCIPLINE'

export interface TaskPerson {
  id: string
  username: string
  firstName: string
  lastName: string
  avatar?: { id: string } | null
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
  labels: TaskLabel[]
}

export interface CreateTaskInput {
  title: string
  description?: string
  priority: TaskPriority
  dueDate?: string | null
  assignees: string[]
  mainAssigneeId: string | null
  labelIds?: string[]
}

export interface UpdateTaskInput {
  title?: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  dueDate?: string | null
  assignees?: string[]
  mainAssigneeId?: string | null
  labelIds?: string[]
}

export interface TaskLabel {
  id: string
  name: string
  color: string
  category: LabelCategory
}
