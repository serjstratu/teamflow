import { expect, test } from '@playwright/test'

import { designWorkspace, member, mockSignedInUser, owner } from './team.fixtures'

const memberUrl = '/team/workspace-1/members/user-2'
const memberApi = '**/api/workspaces/workspace-1/team/user-2'

test.beforeEach(async ({ page }) => {
  await mockSignedInUser(page)
  await page.route('**/api/workspaces', (route) =>
    route.fulfill({ json: { workspaces: [designWorkspace] } }),
  )
  await page.route('**/api/workspaces/workspace-1/team', (route) =>
    route.fulfill({ json: { team: [owner, member] } }),
  )
  await page.route(memberApi, (route) => route.fulfill({ json: { member } }))
})

test.describe('Team member page', () => {
  test('opens from the team list and returns back', async ({ page }) => {
    await page.goto('/team')
    await page.getByRole('link', { name: /Maria Popescu/ }).click()

    await expect(page).toHaveURL(/\/team\/workspace-1\/members\/user-2$/)
    await expect(page.getByRole('heading', { name: 'Maria Popescu' })).toBeVisible()
    await expect(page.getByText('@maria')).toBeVisible()

    await page.getByRole('link', { name: 'Back to team' }).click()
    await expect(page).toHaveURL(/\/team$/)
    await expect(page.getByRole('heading', { name: 'Workspace members' })).toBeVisible()
  })

  test('shows the workload overview', async ({ page }) => {
    await page.goto(memberUrl)

    const overview = page.locator('section').filter({
      has: page.getByRole('heading', { name: 'Workload overview' }),
    })
    await expect(overview.getByText('5 active')).toBeVisible()

    for (const [label, value] of [
      ['Total tasks', '6'],
      ['To do', '3'],
      ['In progress', '2'],
      ['Done', '1'],
    ]) {
      const card = overview.getByText(label, { exact: true }).locator('..')
      await expect(card.getByText(value, { exact: true })).toBeVisible()
    }
  })

  test('shows assigned tasks with status, priority and due date', async ({ page }) => {
    await page.goto(memberUrl)

    const mainTask = page.getByRole('row', { name: /Prepare mockups/ })
    await expect(mainTask).toContainText('Website')
    await expect(mainTask.getByText('Main', { exact: true })).toBeVisible()
    await expect(mainTask.getByRole('cell').nth(1)).toHaveText('In progress')
    await expect(mainTask.getByRole('cell').nth(2)).toHaveText('Urgent')
    await expect(mainTask.getByRole('cell').nth(3)).toHaveText('Dec 15, 2026')

    const secondTask = page.getByRole('row', { name: /Review copy/ })
    await expect(secondTask.getByText('Main', { exact: true })).toHaveCount(0)
    await expect(secondTask.getByRole('cell').nth(1)).toHaveText('To do')
    await expect(secondTask.getByRole('cell').nth(2)).toHaveText('Not urgent')
    await expect(secondTask.getByRole('cell').nth(3)).toHaveText('—')
  })

  test.describe('in a time zone behind UTC', () => {
    test.use({ timezoneId: 'America/New_York' })

    test('keeps the due date on the same calendar day', async ({ page }) => {
      await page.goto(memberUrl)

      const task = page.getByRole('row', { name: /Prepare mockups/ })
      await expect(task.getByRole('cell').nth(3)).toHaveText('Dec 15, 2026')
    })
  })

  test('shows an empty state for a member without tasks', async ({ page }) => {
    await page.route(memberApi, (route) =>
      route.fulfill({ json: { member: { ...owner, user: member.user } } }),
    )
    await page.goto(memberUrl)

    await expect(page.getByText('No tasks assigned yet.')).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
  })

  test('shows not found and links back to the team', async ({ page }) => {
    await page.route(memberApi, (route) =>
      route.fulfill({ status: 404, json: { message: 'Team member not found' } }),
    )
    await page.goto(memberUrl)

    await expect(page.getByText('Team member not found.')).toBeVisible()
    await page.getByRole('link', { name: 'Back to team' }).click()
    await expect(page).toHaveURL(/\/team$/)
  })

  test('recovers after the member fails to load', async ({ page }) => {
    let shouldFail = true
    await page.route(memberApi, (route) =>
      route.fulfill(
        shouldFail
          ? { status: 500, json: { message: 'Member unavailable' } }
          : { json: { member } },
      ),
    )
    await page.goto(memberUrl)
    await expect(page.getByText('Member unavailable')).toBeVisible()

    shouldFail = false
    await page.getByRole('button', { name: 'Try again' }).click()

    await expect(page.getByRole('heading', { name: 'Maria Popescu' })).toBeVisible()
  })
})
