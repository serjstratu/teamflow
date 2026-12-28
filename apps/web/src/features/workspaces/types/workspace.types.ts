export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER'

export interface WorkspaceListItem {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  ownerId: string
  members: {
    role: WorkspaceRole
  }[]
  _count: {
    members: number
    projects: number
  }
}

export interface WorkspaceMember {
  id: string
  role: WorkspaceRole
  createdAt: string
  user: {
    id: string
    username: string
    firstName: string
    lastName: string
    avatar?: { id: string } | null
  }
}

export interface Workspace {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  ownerId: string
  owner: {
    id: string
    username: string
    firstName: string
    lastName: string
  }
  members: WorkspaceMember[]
}

export interface WorkspacesResponse {
  workspaces: WorkspaceListItem[]
}

export interface WorkspaceResponse {
  workspace: Workspace
}
