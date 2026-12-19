import { expect, test } from '@playwright/test'

test('sidebar navigation and state persist across reloads', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({
    json: {
      user: {
        id: '1', username: 'test-user', email: 'test@example.com',
        firstName: 'Test', lastName: 'User', role: 'USER',
      },
    },
  }))

  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('link', { name: 'Projects' })).toHaveAttribute('title', 'Projects')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  await page.getByRole('link', { name: 'Projects' }).click()
  await expect(page).toHaveURL(/\/projects$/)
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible()
  await expect(page.getByText('TeamFlow', { exact: true })).toBeVisible()
})
