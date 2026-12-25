import { expect, test } from '@playwright/test'

import { mockWorkspace, workspaceApi, workspaceUrl } from './workspace.fixtures'

test.describe('Workspace page', () => {
  test('shows workspace details and members', async ({ page }) => {
    await mockWorkspace(page)
    await page.goto(workspaceUrl)

    await expect(page.getByRole('heading', { name: 'Design team' })).toBeVisible()

    const details = page.getByRole('region', { name: 'Workspace details' })
    for (const [label, value] of [
      ['Owner', 'John Doe'],
      ['Members', '2'],
      ['Created', 'December 1, 2026'],
      ['Your role', 'OWNER'],
    ]) {
      const card = details
        .getByRole('article')
        .filter({ has: page.getByText(label, { exact: true }) })
      await expect(card.getByText(value, { exact: true })).toBeVisible()
    }

    const members = page.getByRole('region', { name: 'Workspace members' })
    await expect(members.getByRole('listitem')).toHaveCount(2)
    const maria = members.getByRole('listitem').filter({ hasText: 'Maria Popescu' })
    await expect(maria).toContainText('@maria')
    await expect(maria).toContainText('MEMBER')
  })

  for (const role of ['OWNER', 'ADMIN'] as const) {
    test(`lets ${role} manage the workspace`, async ({ page }) => {
      await mockWorkspace(page, role)
      await page.goto(workspaceUrl)

      await expect(page.getByRole('button', { name: 'Invite user' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Add label' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Edit Bug' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Delete Bug' })).toBeVisible()
    })
  }

  test('gives MEMBER read-only access', async ({ page }) => {
    await mockWorkspace(page, 'MEMBER')
    await page.goto(workspaceUrl)

    await expect(
      page.getByRole('region', { name: 'Workspace labels' }).getByText('Bug', { exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Invite user' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Add label' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Edit Bug' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Delete Bug' })).toHaveCount(0)
  })

  for (const [status, message] of [
    [404, 'Workspace not found or you do not have access.'],
    [500, 'Unable to load workspace. Please try again.'],
  ] as const) {
    test(`explains a ${status} response and links back to the list`, async ({ page }) => {
      await mockWorkspace(page)
      await page.route('**/api/workspaces', (route) => route.fulfill({ json: { workspaces: [] } }))
      await page.route(workspaceApi, (route) => route.fulfill({ status, json: {} }))
      await page.goto(workspaceUrl)

      await expect(page.getByText(message)).toBeVisible()
      await page.getByRole('link', { name: 'Back to workspaces' }).click()
      await expect(page).toHaveURL(/\/workspaces$/)
    })
  }
})
