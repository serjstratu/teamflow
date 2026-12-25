import { expect, test } from '@playwright/test'

import { designWorkspace, member, mockSignedInUser, owner, salesWorkspace } from './team.fixtures'

test.beforeEach(async ({ page }) => {
  await mockSignedInUser(page)
  await page.route('**/api/workspaces', (route) =>
    route.fulfill({ json: { workspaces: [designWorkspace, salesWorkspace] } }),
  )
  await page.route('**/api/workspaces/workspace-1/team', (route) =>
    route.fulfill({ json: { team: [owner, member] } }),
  )
})

test.describe('Team page', () => {
  test('opens from the sidebar and shows members with their workload', async ({ page }) => {
    await page.goto('/projects')
    await page.getByRole('link', { name: 'Team', exact: true }).click()

    await expect(page).toHaveURL(/\/team$/)
    await expect(page.getByRole('heading', { name: 'Team', exact: true })).toBeVisible()
    await expect(page.getByText('2 members')).toBeVisible()

    const row = page.getByRole('row', { name: /Maria Popescu/ })
    await expect(row).toContainText('@maria')
    await expect(row.getByRole('cell').nth(1)).toHaveText('MEMBER')
    await expect(row.getByRole('cell').nth(2)).toHaveText('6')
    await expect(row.getByRole('cell').nth(3)).toHaveText('5')
  })

  test('switches the team when another workspace is selected', async ({ page }) => {
    await page.route('**/api/workspaces/workspace-2/team', (route) =>
      route.fulfill({ json: { team: [owner] } }),
    )
    await page.goto('/team')
    await expect(page.getByRole('link', { name: /Maria Popescu/ })).toBeVisible()

    await page.getByRole('combobox', { name: 'Select workspace' }).click()
    await page.getByRole('option', { name: 'Sales team' }).click()

    await expect(page.getByRole('link', { name: /John Doe/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Maria Popescu/ })).toHaveCount(0)
    await expect(page.getByRole('combobox', { name: 'Select workspace' })).toContainText(
      'Sales team',
    )
  })

  test('shows a loader while the team is loading', async ({ page }) => {
    let release = () => {}
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/api/workspaces/workspace-1/team', async (route) => {
      await pending
      await route.fulfill({ json: { team: [member] } })
    })
    await page.goto('/team')

    const loader = page.getByRole('status', { name: 'Loading team' })
    await expect(loader).toBeVisible()
    release()
    await expect(page.getByRole('link', { name: /Maria Popescu/ })).toBeVisible()
    await expect(loader).toHaveCount(0)
  })

  test('shows an empty state when the user has no workspaces', async ({ page }) => {
    await page.route('**/api/workspaces', (route) => route.fulfill({ json: { workspaces: [] } }))
    await page.goto('/team')

    await expect(
      page.getByRole('heading', { name: 'Create or join a workspace first' }),
    ).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Select workspace' })).toBeDisabled()
  })

  test('shows an empty state when the team has no members', async ({ page }) => {
    await page.route('**/api/workspaces/workspace-1/team', (route) =>
      route.fulfill({ json: { team: [] } }),
    )
    await page.goto('/team')

    await expect(page.getByRole('heading', { name: 'No team members found' })).toBeVisible()
  })

  test('recovers after workspaces fail to load', async ({ page }) => {
    let shouldFail = true
    await page.route('**/api/workspaces', (route) =>
      route.fulfill(
        shouldFail
          ? { status: 500, json: { message: 'Workspaces unavailable' } }
          : { json: { workspaces: [designWorkspace] } },
      ),
    )
    await page.goto('/team')
    await expect(page.getByRole('alert')).toBeVisible()

    shouldFail = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('link', { name: /Maria Popescu/ })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('recovers after the team fails to load', async ({ page }) => {
    let shouldFail = true
    await page.route('**/api/workspaces/workspace-1/team', (route) =>
      route.fulfill(
        shouldFail
          ? { status: 500, json: { message: 'Team unavailable' } }
          : { json: { team: [member] } },
      ),
    )
    await page.goto('/team')
    await expect(page.getByRole('alert')).toContainText('Team unavailable')

    shouldFail = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('link', { name: /Maria Popescu/ })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('explains when access to the workspace is denied', async ({ page }) => {
    await page.route('**/api/workspaces/workspace-1/team', (route) =>
      route.fulfill({ status: 403, json: { message: 'Forbidden' } }),
    )
    await page.goto('/team')

    await expect(page.getByRole('alert')).toContainText('You do not have access to this workspace.')
  })
})
