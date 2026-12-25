import { expect, test } from '@playwright/test'

import {
  invitationsApi,
  mockWorkspace,
  workspaceApi,
  workspaceFor,
  workspaceUrl,
} from './workspace.fixtures'

test.beforeEach(async ({ page }) => {
  await mockWorkspace(page)
})

test.describe('Workspace invitations', () => {
  test('invites an existing user and refreshes the members', async ({ page }) => {
    let requestBody: unknown
    let invited = false
    await page.route(invitationsApi, async (route) => {
      requestBody = route.request().postDataJSON()
      invited = true
      await route.fulfill({ status: 201, json: {} })
    })
    await page.route(workspaceApi, async (route) => {
      const workspace = workspaceFor('OWNER')
      if (invited) {
        workspace.members.push({
          id: 'membership-3',
          role: 'MEMBER',
          createdAt: workspace.createdAt,
          user: { id: 'user-3', username: 'alex', firstName: 'Alex', lastName: 'Morgan' },
        })
      }
      await route.fulfill({ json: { workspace } })
    })
    await page.goto(workspaceUrl)
    const members = page.getByRole('region', { name: 'Workspace members' })
    await expect(members.getByRole('listitem')).toHaveCount(2)

    await page.getByRole('button', { name: 'Invite user' }).click()
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' })
    await dialog.getByLabel('Email').fill('Alex@Example.com')
    await dialog.getByRole('button', { name: 'Send invitation' }).click()

    await expect(page.getByText('Invitation sent')).toBeVisible()
    await expect(dialog).toHaveCount(0)
    await expect(members.getByRole('listitem')).toHaveCount(3)
    await expect(members.getByText('Alex Morgan')).toBeVisible()
    expect(requestBody).toEqual({ email: 'alex@example.com' })
  })

  test('invites a new user with normalized account details', async ({ page }) => {
    let requestBody: unknown
    await page.route(invitationsApi, async (route) => {
      requestBody = route.request().postDataJSON()
      await route.fulfill({ status: 201, json: {} })
    })
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Invite user' }).click()
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' })
    await dialog.getByRole('button', { name: 'New account' }).click()
    await dialog.getByLabel('First name').fill(' Alex ')
    await dialog.getByLabel('Last name').fill(' Morgan ')
    await dialog.getByLabel('Email').fill('Alex@Example.com')
    await dialog.getByLabel('Username').fill('Alex.Morgan')
    await dialog.getByRole('button', { name: 'Send invitation' }).click()

    await expect(page.getByText('Invitation sent')).toBeVisible()
    expect(requestBody).toEqual({
      username: 'alex.morgan',
      email: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'Morgan',
    })
  })

  test('does not submit an invalid email', async ({ page }) => {
    let requestSent = false
    await page.route(invitationsApi, async (route) => {
      requestSent = true
      await route.fulfill({ status: 201, json: {} })
    })
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Invite user' }).click()
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' })
    const email = dialog.getByLabel('Email')
    await email.fill('not-an-email')
    await dialog.getByRole('button', { name: 'Send invitation' }).click()

    // The browser focuses the first invalid field when it blocks submission.
    await expect(email).toBeFocused()
    await expect(dialog).toBeVisible()
    expect(requestSent).toBe(false)
  })

  test('shows an API error and allows retry', async ({ page }) => {
    let shouldFail = true
    await page.route(invitationsApi, (route) =>
      route.fulfill(
        shouldFail
          ? { status: 409, json: { message: 'User is already a member' } }
          : { status: 201, json: {} },
      ),
    )
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Invite user' }).click()
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' })
    await dialog.getByLabel('Email').fill('alex@example.com')
    await dialog.getByRole('button', { name: 'Send invitation' }).click()
    await expect(dialog.getByRole('alert')).toHaveText('User is already a member')
    await expect(dialog.getByLabel('Email')).toHaveValue('alex@example.com')

    shouldFail = false
    await dialog.getByRole('button', { name: 'Send invitation' }).click()
    await expect(page.getByText('Invitation sent')).toBeVisible()
  })
})
