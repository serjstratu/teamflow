import type { Page } from '@playwright/test'

type Role = 'OWNER' | 'ADMIN' | 'MEMBER'

const createdAt = '2026-12-01T12:00:00.000Z'

const john = { id: 'user-1', username: 'john', firstName: 'John', lastName: 'Doe' }
const maria = { id: 'user-2', username: 'maria', firstName: 'Maria', lastName: 'Popescu' }

export const bug = { id: 'label-1', name: 'Bug', color: '#ff0000', category: 'TYPE' }
export const frontend = { id: 'label-2', name: 'Frontend', color: '#0000ff', category: 'AREA' }

export const workspaceUrl = '/workspaces/workspace-1'
export const workspaceApi = '**/api/workspaces/workspace-1'
export const labelsApi = `${workspaceApi}/labels`
export const invitationsApi = `${workspaceApi}/invitations`

export function listItem(id: string, name: string, role: Role, members: number, projects: number) {
  return {
    id,
    name,
    ownerId: role === 'OWNER' ? john.id : maria.id,
    createdAt,
    updatedAt: createdAt,
    members: [{ role }],
    _count: { members, projects },
  }
}

/** Workspace details as seen by John, the signed-in user, in the given role. */
export function workspaceFor(role: Role) {
  const owner = role === 'OWNER' ? john : maria

  return {
    id: 'workspace-1',
    name: 'Design team',
    ownerId: owner.id,
    createdAt,
    updatedAt: createdAt,
    owner,
    members: [
      { id: 'membership-1', role, createdAt, user: john },
      {
        id: 'membership-2',
        role: role === 'OWNER' ? 'MEMBER' : 'OWNER',
        createdAt,
        user: maria,
      },
    ],
  }
}

export async function mockSignedInUser(page: Page) {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: { user: { ...john, email: 'john@example.com', role: 'USER' } } }),
  )
}

export async function mockWorkspace(page: Page, role: Role = 'OWNER') {
  await mockSignedInUser(page)
  await page.route(workspaceApi, (route) =>
    route.fulfill({ json: { workspace: workspaceFor(role) } }),
  )
  await page.route(labelsApi, (route) => route.fulfill({ json: { labels: [bug, frontend] } }))
}
