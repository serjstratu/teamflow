import { expect, test } from '@playwright/test'

import { listItem, mockWorkspace } from './workspace.fixtures'

const workspacesApi = '**/api/workspaces'
const design = listItem('workspace-1', 'Design team', 'OWNER', 2, 1)
const sales = listItem('workspace-2', 'Sales team', 'MEMBER', 5, 3)

test.beforeEach(async ({ page }) => {
  await mockWorkspace(page)
  await page.route(workspacesApi, (route) =>
    route.fulfill({ json: { workspaces: [design, sales] } }),
  )
})

test.describe('Workspaces page', () => {
  test('shows workspaces with roles and totals', async ({ page }) => {
    await page.goto('/workspaces')

    const list = page.getByRole('region', { name: 'Your workspaces' })
    const designCard = list.getByRole('link', { name: /Design team/ })
    await expect(designCard).toContainText('Owner')
    await expect(designCard).toContainText('2 members')
    await expect(designCard).toContainText('1 project')
    const salesCard = list.getByRole('link', { name: /Sales team/ })
    await expect(salesCard).toContainText('Member')
    await expect(salesCard).toContainText('5 members')
    await expect(salesCard).toContainText('3 projects')

    const overview = page.getByRole('region', { name: 'Workspace overview' })
    for (const [label, value] of [
      ['Available to you', '2'],
      ['Owned by you', '1'],
      ['Across your teams', '7'],
    ]) {
      const card = overview.getByRole('article').filter({ hasText: label })
      await expect(card.getByText(value, { exact: true })).toBeVisible()
    }
  })

  test('opens a workspace and returns to the list', async ({ page }) => {
    await page.goto('/workspaces')
    await page.getByRole('link', { name: /Design team/ }).click()

    await expect(page).toHaveURL(/\/workspaces\/workspace-1$/)
    await expect(page.getByRole('heading', { name: 'Design team' })).toBeVisible()

    await page.getByRole('link', { name: 'Back to workspaces' }).click()
    await expect(page).toHaveURL(/\/workspaces$/)
    await expect(page.getByRole('heading', { name: 'Workspaces', exact: true })).toBeVisible()
  })

  test('shows an empty state', async ({ page }) => {
    await page.route(workspacesApi, (route) => route.fulfill({ json: { workspaces: [] } }))
    await page.goto('/workspaces')

    await expect(page.getByRole('heading', { name: 'No workspaces yet' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Workspace overview' })).toHaveCount(0)
  })

  test('recovers after workspaces fail to load', async ({ page }) => {
    let shouldFail = true
    await page.route(workspacesApi, (route) =>
      route.fulfill(shouldFail ? { status: 500, json: {} } : { json: { workspaces: [design] } }),
    )
    await page.goto('/workspaces')
    await expect(page.getByRole('alert')).toContainText('Unable to load workspaces.')

    shouldFail = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('link', { name: /Design team/ })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})

test.describe('Create workspace', () => {
  test('sends a trimmed name and opens the new workspace', async ({ page }) => {
    let requestBody: unknown
    await page.route(workspacesApi, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback()
      requestBody = route.request().postDataJSON()
      await route.fulfill({ status: 201, json: { workspace: { id: 'workspace-1' } } })
    })
    await page.goto('/workspaces')

    await page.getByRole('button', { name: 'Create workspace' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create a workspace' })
    await dialog.getByLabel('Workspace name').fill('  Design team  ')
    await dialog.getByRole('button', { name: 'Create workspace' }).click()

    await expect(page).toHaveURL(/\/workspaces\/workspace-1$/)
    await expect(page.getByRole('heading', { name: 'Design team' })).toBeVisible()
    expect(requestBody).toEqual({ name: 'Design team' })
  })

  test('keeps the entered name when creation fails', async ({ page }) => {
    await page.route(workspacesApi, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 400, json: { message: 'Workspace name is invalid' } })
        : route.fallback(),
    )
    await page.goto('/workspaces')

    await page.getByRole('button', { name: 'Create workspace' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create a workspace' })
    await dialog.getByLabel('Workspace name').fill('Design team')
    await dialog.getByRole('button', { name: 'Create workspace' }).click()

    await expect(dialog.getByRole('alert')).toHaveText('Workspace name is invalid')
    await expect(dialog.getByLabel('Workspace name')).toHaveValue('Design team')
    await expect(page).toHaveURL(/\/workspaces$/)
  })
  test('requires a nonblank name', async ({ page }) => {
    let requestSent = false
    await page.route(workspacesApi, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback()
      requestSent = true
      await route.fulfill({ status: 400, json: { message: 'Rejected by the API' } })
    })
    await page.goto('/workspaces')

    await page.getByRole('button', { name: 'Create workspace' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create a workspace' })
    await dialog.getByLabel('Workspace name').fill('   ')
    await dialog.getByRole('button', { name: 'Create workspace' }).click()

    await expect(dialog.getByRole('alert')).toHaveText('Workspace name is required.')
    expect(requestSent).toBe(false)
  })

  test('clears the error when the dialog is reopened', async ({ page }) => {
    await page.route(workspacesApi, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 400, json: { message: 'Workspace name is invalid' } })
        : route.fallback(),
    )
    await page.goto('/workspaces')

    await page.getByRole('button', { name: 'Create workspace' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create a workspace' })
    await dialog.getByLabel('Workspace name').fill('Design team')
    await dialog.getByRole('button', { name: 'Create workspace' }).click()
    await expect(dialog.getByRole('alert')).toBeVisible()

    await dialog.getByRole('button', { name: 'Close dialog' }).click()
    await expect(dialog).toHaveCount(0)
    await page.getByRole('button', { name: 'Create workspace' }).click()

    await expect(dialog.getByLabel('Workspace name')).toBeVisible()
    await expect(dialog.getByRole('alert')).toHaveCount(0)
  })
})
