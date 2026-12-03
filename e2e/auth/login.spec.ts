import { test, expect } from '@playwright/test'

test('user can log in successfully', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Username').fill('test-user')
    await page.getByLabel('Password').fill('123456')

    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(/dashboard/)
})
