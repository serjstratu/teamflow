export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE'

export type TaskPriority = 'URGENT' | 'IMPORTANT' | 'NOT_URGENT'

export interface TeamTask {
    id: string
    title: string
    status: TaskStatus
    priority: TaskPriority
    dueDate: string | null
    createdAt: string
    project: {
        id: string
        name: string
    }
    isMain: boolean
}

export interface TeamMember {
    user: {
        id: string
        username: string
        firstName: string
        lastName: string
        avatar?: { id: string } | null
    }
    role: WorkspaceRole
    workload: {
        total: number
        todo: number
        inProgress: number
        done: number
        current: number
    }
    tasks: TeamTask[]
}

export interface TeamResponse {
    team: TeamMember[]
}

export interface TeamMemberResponse {
    member: TeamMember
}
