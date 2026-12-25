import { expect, test, type Page } from '@playwright/test'

import { bug, labelsApi, mockWorkspace, workspaceUrl } from './workspace.fixtures'

const labelsRegion = (page: Page) => page.getByRole('region', { name: 'Workspace labels' })

test.beforeEach(async ({ page }) => {
  await mockWorkspace(page)
})

test.describe('Workspace labels', () => {
  test('groups labels by category', async ({ page }) => {
    await page.goto(workspaceUrl)

    const labels = labelsRegion(page)
    for (const [category, name] of [
      ['TYPE', 'Bug'],
      ['AREA', 'Frontend'],
    ]) {
      const group = labels.getByRole('heading', { name: category, exact: true }).locator('..')
      await expect(group.getByText(name, { exact: true })).toBeVisible()
    }
    await expect(labels.getByRole('heading', { name: 'DISCIPLINE' })).toHaveCount(0)
  })

  test('shows an empty state', async ({ page }) => {
    await page.route(labelsApi, (route) => route.fulfill({ json: { labels: [] } }))
    await page.goto(workspaceUrl)

    await expect(page.getByText('No labels created yet.')).toBeVisible()
  })

  test('recovers after labels fail to load', async ({ page }) => {
    let shouldFail = true
    await page.route(labelsApi, (route) =>
      route.fulfill(shouldFail ? { status: 500, json: {} } : { json: { labels: [bug] } }),
    )
    await page.goto(workspaceUrl)

    const labels = labelsRegion(page)
    await expect(labels.getByRole('alert')).toContainText('Unable to load workspace labels.')
    await expect(page.getByText('No labels created yet.')).toHaveCount(0)

    shouldFail = false
    await labels.getByRole('button', { name: 'Try again' }).click()

    await expect(labels.getByText('Bug', { exact: true })).toBeVisible()
    await expect(labels.getByRole('alert')).toHaveCount(0)
  })

  test('creates a label in the selected category', async ({ page }) => {
    let requestBody: unknown
    await page.route(labelsApi, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback()
      requestBody = route.request().postDataJSON()
      await route.fulfill({
        status: 201,
        json: { label: { id: 'label-3', ...route.request().postDataJSON() } },
      })
    })
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Add label' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create label' })
    await dialog.getByLabel('Name').fill(' Research ')
    await dialog.getByRole('combobox', { name: 'Category' }).click()
    await page.getByRole('option', { name: 'Discipline' }).click()
    await dialog.getByLabel('Color').fill('#00ff00')
    await dialog.getByRole('button', { name: 'Create label' }).click()

    await expect(page.getByText('Label created')).toBeVisible()
    await expect(dialog).toHaveCount(0)
    const group = labelsRegion(page).getByRole('heading', { name: 'DISCIPLINE' }).locator('..')
    await expect(group.getByText('Research', { exact: true })).toBeVisible()
    expect(requestBody).toEqual({ name: 'Research', color: '#00ff00', category: 'DISCIPLINE' })
  })

  test('requires a nonblank name', async ({ page }) => {
    let requestSent = false
    await page.route(labelsApi, async (route) => {
      if (route.request().method() !== 'POST') return route.fallback()
      requestSent = true
      await route.fulfill({ status: 201, json: { label: bug } })
    })
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Add label' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create label' })
    await dialog.getByLabel('Name').fill('   ')
    await dialog.getByRole('button', { name: 'Create label' }).click()

    await expect(dialog.getByRole('alert')).toHaveText('Label name is required.')
    expect(requestSent).toBe(false)
  })

  test('keeps the dialog open when saving fails', async ({ page }) => {
    await page.route(labelsApi, (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 409, json: { message: 'Label already exists' } })
        : route.fallback(),
    )
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Add label' }).click()
    const dialog = page.getByRole('dialog', { name: 'Create label' })
    await dialog.getByLabel('Name').fill('Bug')
    await dialog.getByRole('button', { name: 'Create label' }).click()

    await expect(dialog.getByRole('alert')).toHaveText('Label already exists')
    await expect(dialog.getByLabel('Name')).toHaveValue('Bug')
  })

  test('edits a label without changing its category', async ({ page }) => {
    let method = ''
    await page.route(`${labelsApi}/label-1`, async (route) => {
      method = route.request().method()
      await route.fulfill({ json: { label: { ...bug, name: 'Defect' } } })
    })
    await page.goto(workspaceUrl)

    await page.getByRole('button', { name: 'Edit Bug' }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit label' })
    await expect(dialog.getByLabel('Name')).toHaveValue('Bug')
    await expect(dialog.getByRole('combobox', { name: 'Category' })).toBeDisabled()
    await dialog.getByLabel('Name').fill('Defect')
    await dialog.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByText('Label updated')).toBeVisible()
    await expect(labelsRegion(page).getByText('Defect', { exact: true })).toBeVisible()
    await expect(labelsRegion(page).getByText('Bug', { exact: true })).toHaveCount(0)
    expect(method).toBe('PATCH')
  })

  test('deletes a label only after confirmation', async ({ page }) => {
    const methods: string[] = []
    await page.route(`${labelsApi}/label-1`, async (route) => {
      methods.push(route.request().method())
      await route.fulfill({ status: 204 })
    })
    await page.goto(workspaceUrl)
    const label = labelsRegion(page).getByText('Bug', { exact: true })

    page.once('dialog', (dialog) => dialog.dismiss())
    await page.getByRole('button', { name: 'Delete Bug' }).click()
    await expect(label).toBeVisible()
    expect(methods).toEqual([])

    let message = ''
    page.once('dialog', (dialog) => {
      message = dialog.message()
      return dialog.accept()
    })
    await page.getByRole('button', { name: 'Delete Bug' }).click()
    await expect(page.getByText('Label deleted')).toBeVisible()
    await expect(label).toHaveCount(0)
    expect(message).toBe('Delete label "Bug"?')
    expect(methods).toEqual(['DELETE'])
  })

  test('keeps the label when deletion fails', async ({ page }) => {
    await page.route(`${labelsApi}/label-1`, (route) =>
      route.fulfill({ status: 500, json: { message: 'Label is unavailable' } }),
    )
    await page.goto(workspaceUrl)

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Delete Bug' }).click()

    await expect(page.getByText('Label is unavailable')).toBeVisible()
    await expect(labelsRegion(page).getByText('Bug', { exact: true })).toBeVisible()
  })
})
