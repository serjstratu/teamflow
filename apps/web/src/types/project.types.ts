export type ProjectVisibility = 'WORKSPACE' | 'RESTRICTED'

export type ProjectStatus = 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED'

export interface Project {
  id: string
  workspaceId: string
  name: string
  description: string | null
  visibility: ProjectVisibility
  status: ProjectStatus
  createdById: string
  createdAt: string
  updatedAt: string
}

export interface ProjectsResponse {
  projects: Project[]
}

export interface ProjectResponse {
  project: Project
}

export interface CreateProjectInput {
  name: string
  description?: string
  visibility: ProjectVisibility
}

export interface UpdateProjectInput {
  name?: string
  description?: string | null
  status?: ProjectStatus
}
