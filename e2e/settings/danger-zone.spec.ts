import { expect, test } from '@playwright/test'

const workspace = {
  id: 'workspace-1',
  name: 'Design team',
  ownerId: 'user-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  members: [{ role: 'OWNER' }],
  _count: { members: 1, projects: 0 },
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({
    json: { user: {
      id: 'user-1', username: 'john', email: 'john@example.com',
      firstName: 'John', lastName: 'Doe', role: 'USER',
    } },
  }))
  await page.route('**/api/workspaces', (route) => route.fulfill({ json: { workspaces: [workspace] } }))
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Danger zone' }).click()
  await expect(page.getByText(workspace.name, { exact: true })).toBeVisible()
})

test('confirms deletion and removes the workspace from the list', async ({ page }) => {
  let deleted = false
  await page.route('**/api/workspaces/workspace-1', async (route) => {
    expect(route.request().method()).toBe('DELETE')
    deleted = true
    await route.fulfill({ status: 204 })
  })

  await page.getByRole('button', { name: 'Delete workspace' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete workspace' })
  const confirm = dialog.getByRole('button', { name: 'Delete workspace' })
  await expect(confirm).toBeDisabled()
  await dialog.getByLabel(/Type Design team to confirm/).fill('Design')
  await expect(confirm).toBeDisabled()
  expect(deleted).toBe(false)
  await dialog.getByLabel(/Type Design team to confirm/).fill(workspace.name)
  await confirm.click()

  await expect(page.getByText('Workspace deleted.')).toBeVisible()
  await expect(page.getByText("You don't own any workspaces.")).toBeVisible()
  expect(deleted).toBe(true)
})

test('cancelling clears the confirmation', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete workspace' }).click()
  let dialog = page.getByRole('dialog', { name: 'Delete workspace' })
  await dialog.getByLabel(/Type Design team to confirm/).fill(workspace.name)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Delete workspace' }).click()
  dialog = page.getByRole('dialog', { name: 'Delete workspace' })
  await expect(dialog.getByLabel(/Type Design team to confirm/)).toHaveValue('')
  await expect(dialog.getByRole('button', { name: 'Delete workspace' })).toBeDisabled()
})

test('shows an error and allows retry after a failed deletion', async ({ page }) => {
  let attempts = 0
  await page.route('**/api/workspaces/workspace-1', async (route) => {
    attempts += 1
    await route.fulfill(attempts === 1
      ? { status: 500, json: { message: 'Unable to delete workspace' } }
      : { status: 204 })
  })

  await page.getByRole('button', { name: 'Delete workspace' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete workspace' })
  await dialog.getByLabel(/Type Design team to confirm/).fill(workspace.name)
  await dialog.getByRole('button', { name: 'Delete workspace' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Unable to delete workspace')
  await dialog.getByRole('button', { name: 'Delete workspace' }).click()
  await expect(page.getByText('Workspace deleted.')).toBeVisible()
  expect(attempts).toBe(2)
})

test('lists only workspaces owned by the user', async ({ page }) => {
  await page.route('**/api/workspaces', (route) => route.fulfill({ json: { workspaces: [
    workspace,
    { ...workspace, id: 'workspace-2', name: 'Admin team', members: [{ role: 'ADMIN' }] },
    { ...workspace, id: 'workspace-3', name: 'Member team', members: [{ role: 'MEMBER' }] },
  ] } }))
  await page.reload()
  await page.getByRole('button', { name: 'Danger zone' }).click()

  await expect(page.getByText(workspace.name, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Delete workspace' })).toHaveCount(1)
  await expect(page.getByText('Admin team')).toHaveCount(0)
  await expect(page.getByText('Member team')).toHaveCount(0)
})

test('recovers after workspaces fail to load', async ({ page }) => {
  let shouldFail = true
  await page.route('**/api/workspaces', (route) => route.fulfill(shouldFail
    ? { status: 500, json: { message: 'Server error' } }
    : { json: { workspaces: [workspace] } }))
  await page.reload()
  await page.getByRole('button', { name: 'Danger zone' }).click()
  await expect(page.getByRole('alert')).toContainText('Unable to load workspaces. Please try again.')
  await expect(page.getByRole('button', { name: 'Delete workspace' })).toHaveCount(0)

  shouldFail = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(workspace.name, { exact: true })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('locks the dialog while deletion is in progress', async ({ page }) => {
  let release = () => {}
  const pending = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/api/workspaces/workspace-1', async (route) => {
    await pending
    await route.fulfill({ status: 204 })
  })

  await page.getByRole('button', { name: 'Delete workspace' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete workspace' })
  await dialog.getByLabel(/Type Design team to confirm/).fill(workspace.name)
  await dialog.getByRole('button', { name: 'Delete workspace' }).click()

  await expect(dialog.getByRole('button', { name: 'Deleting…' })).toBeDisabled()
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()

  release()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Workspace deleted.')).toBeVisible()
})
