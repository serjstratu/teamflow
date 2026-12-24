import type { WorkspaceLabel } from '@/features/workspaces/types/workspace-label.types.ts'
import type { Workspace } from '@/features/workspaces/types/workspace.types.ts'

const serj = { id: 'owner-1', username: 'serj', firstName: 'Serj', lastName: 'Owner' }
const alex = { id: 'member-1', username: 'alex', firstName: 'Alex', lastName: 'Member' }

export const workspace: Workspace = {
  id: 'workspace-1',
  name: 'Design team',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ownerId: serj.id,
  owner: serj,
  members: [
    { id: 'membership-1', role: 'OWNER', createdAt: '2026-12-01T10:00:00.000Z', user: serj },
    { id: 'membership-2', role: 'MEMBER', createdAt: '2026-12-02T10:00:00.000Z', user: alex },
  ],
}

export const bug: WorkspaceLabel = {
  id: 'label-bug',
  name: 'Bug',
  color: '#ff0000',
  category: 'TYPE',
}
export const frontend: WorkspaceLabel = {
  id: 'label-frontend',
  name: 'Frontend',
  color: '#0000ff',
  category: 'AREA',
}
