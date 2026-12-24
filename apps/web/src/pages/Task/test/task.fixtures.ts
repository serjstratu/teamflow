import type { Task, TaskPerson } from '@/features/tasks/types/task.types.ts'
import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'

export const anna: TaskPerson = {
  id: 'user-1',
  username: 'anna',
  firstName: 'Anna',
  lastName: 'Lee',
}
export const sam: TaskPerson = { id: 'user-2', username: 'sam', firstName: 'Sam', lastName: 'Fox' }

export const bug: WorkspaceLabel = {
  id: 'label-bug',
  name: 'Bug',
  color: '#ff0000',
  category: 'TYPE',
}
export const feature: WorkspaceLabel = {
  id: 'label-feature',
  name: 'Feature',
  color: '#00ff00',
  category: 'TYPE',
}
export const frontend: WorkspaceLabel = {
  id: 'label-frontend',
  name: 'Frontend',
  color: '#0000ff',
  category: 'AREA',
}

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: 'project-1',
    title: 'Prepare release',
    description: null,
    status: 'TODO',
    priority: 'IMPORTANT',
    createdById: 'user-1',
    dueDate: null,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    assignees: [],
    labels: [],
    ...overrides,
  }
}
