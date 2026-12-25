import type { Page } from '@playwright/test'

const workspace = (id: string, name: string) => ({
  id,
  name,
  ownerId: 'user-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  members: [{ role: 'OWNER' }],
  _count: { members: 2, projects: 1 },
})

export const designWorkspace = workspace('workspace-1', 'Design team')
export const salesWorkspace = workspace('workspace-2', 'Sales team')

export const owner = {
  user: { id: 'user-1', username: 'john', firstName: 'John', lastName: 'Doe' },
  role: 'OWNER',
  workload: { total: 0, todo: 0, inProgress: 0, done: 0, current: 0 },
  tasks: [],
}

const project = { id: 'project-1', name: 'Website' }

export const member = {
  user: { id: 'user-2', username: 'maria', firstName: 'Maria', lastName: 'Popescu' },
  role: 'MEMBER',
  workload: { total: 6, todo: 3, inProgress: 2, done: 1, current: 5 },
  tasks: [
    {
      id: 'task-1',
      title: 'Prepare mockups',
      status: 'IN_PROGRESS',
      priority: 'URGENT',
      // The API returns calendar dates as midnight UTC.
      dueDate: '2026-12-15T00:00:00.000Z',
      createdAt: '2026-12-01T10:00:00.000Z',
      project,
      isMain: true,
    },
    {
      id: 'task-2',
      title: 'Review copy',
      status: 'TODO',
      priority: 'NOT_URGENT',
      dueDate: null,
      createdAt: '2026-12-02T10:00:00.000Z',
      project,
      isMain: false,
    },
  ],
}

export async function mockSignedInUser(page: Page) {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: { user: { ...owner.user, email: 'john@example.com', role: 'USER' } },
    }),
  )
}
