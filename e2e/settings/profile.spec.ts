import { expect, test } from '@playwright/test'

const mockUser = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER',
}

test.beforeEach(async ({ page }) => {
    await page.route('**/api/auth/me', async (route) => {
        await route.fulfill({
            status: 200,
            json: { user: mockUser },
        })
    })

    await page.goto('/settings')
})

test.describe('Profile settings', () => {
    test('should display current user information', async ({ page }) => {
        await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
        await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible()

        await expect(page.getByLabel('First name')).toHaveValue('John')
        await expect(page.getByLabel('Last name')).toHaveValue('Doe')
        await expect(page.getByLabel('Username')).toHaveValue('john')
        await expect(page.getByLabel('Email')).toHaveValue('john@example.com')

        await expect(page.getByLabel('Email')).toBeDisabled()
    })

    test('should update profile successfully', async ({ page }) => {
        let requestBody: unknown

        await page.route('**/api/users/me', async (route) => {
            requestBody = route.request().postDataJSON()

            await route.fulfill({
                status: 200,
                json: {
                    user: {
                        ...mockUser,
                        firstName: 'Jane',
                        lastName: 'Smith',
                        username: 'jane.smith',
                    },
                },
            })
        })

        await page.getByLabel('First name').fill(' Jane ')
        await page.getByLabel('Last name').fill(' Smith ')
        await page.getByLabel('Username').fill(' Jane.Smith ')

        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect.poll(() => requestBody).toEqual({
            firstName: 'Jane',
            lastName: 'Smith',
            username: 'jane.smith',
        })

        await expect(
            page.getByText('Profile updated successfully.'),
        ).toBeVisible()

        await expect(page.getByLabel('First name')).toHaveValue('Jane')
        await expect(page.getByLabel('Last name')).toHaveValue('Smith')
        await expect(page.getByLabel('Username')).toHaveValue('jane.smith')
    })

    test('should keep saved changes after switching tabs', async ({ page }) => {
        await page.route('**/api/users/me', async (route) => {
            await route.fulfill({
                status: 200,
                json: { user: { ...mockUser, firstName: 'Jane' } },
            })
        })

        await page.getByLabel('First name').fill('Jane')
        await page.getByRole('button', { name: 'Save changes' }).click()
        await expect(
            page.getByText('Profile updated successfully.'),
        ).toBeVisible()

        await page.getByRole('button', { name: 'Security' }).click()
        await expect(page.getByLabel('First name')).toHaveCount(0)
        await page.getByRole('button', { name: 'Profile', exact: true }).click()

        await expect(page.getByLabel('First name')).toHaveValue('Jane')
    })

    test('should not submit empty required fields', async ({ page }) => {
        let requestSent = false

        await page.route('**/api/users/me', async (route) => {
            requestSent = true
            await route.continue()
        })

        await page.getByLabel('First name').fill('   ')
        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect(
            page.getByText('Please fill in all required fields.'),
        ).toBeVisible()

        expect(requestSent).toBe(false)
    })

    test('should display API error when profile update fails', async ({ page }) => {
        await page.route('**/api/users/me', async (route) => {
            await route.fulfill({
                status: 400,
                json: {
                    message: 'Username is already taken.',
                },
            })
        })

        await page.getByLabel('Username').fill('existing-user')
        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect(
            page.getByText('Username is already taken.'),
        ).toBeVisible()
    })

    test('should disable submit button while saving', async ({ page }) => {
        await page.route('**/api/users/me', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 300))
            await route.fulfill({
                status: 200,
                json: {
                    user: {
                        ...mockUser,
                        firstName: 'Jane',
                    },
                },
            })
        })

        await page.getByLabel('First name').fill('Jane')
        await page.getByRole('button', { name: 'Save changes' }).click()

        await expect(
            page.getByRole('button', { name: 'Saving...' }),
        ).toBeDisabled()
    })
})
