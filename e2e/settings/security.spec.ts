import { expect, test } from '@playwright/test'

const mockUser = {
    id: 'user-1',
    username: 'john',
    email: 'john@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'USER',
}

const currentPasswordField = (page: import('@playwright/test').Page) =>
    page.getByLabel('Current password', { exact: true })

const newPasswordField = (page: import('@playwright/test').Page) =>
    page.getByLabel('New password', { exact: true })

const confirmPasswordField = (page: import('@playwright/test').Page) =>
    page.getByLabel('Confirm new password', { exact: true })

test.beforeEach(async ({ page }) => {
    await page.route('**/api/auth/me', async (route) => {
        await route.fulfill({
            status: 200,
            json: { user: mockUser },
        })
    })

    await page.goto('/settings')

    await page.getByRole('button', { name: 'Security' }).click()
})

test.describe('Security settings', () => {
    test('should display password fields', async ({ page }) => {
        await expect(
            page.getByRole('heading', { name: 'Change password' }),
        ).toBeVisible()

        await expect(currentPasswordField(page)).toBeVisible()
        await expect(newPasswordField(page)).toBeVisible()
        await expect(confirmPasswordField(page)).toBeVisible()

        await expect(
            page.getByRole('button', { name: 'Change password' }),
        ).toBeVisible()
    })

    test('should show and hide passwords', async ({ page }) => {
        const fields = [
            'Current password',
            'New password',
            'Confirm new password',
        ]

        for (const field of fields) {
            const input = page.getByLabel(field, { exact: true })

            const wrapper = page
                .locator('label')
                .filter({ has: input })

            await expect(input).toHaveAttribute('type', 'password')

            await wrapper.getByRole('button', { name: 'Show' }).click()

            await expect(input).toHaveAttribute('type', 'text')

            await wrapper.getByRole('button', { name: 'Hide' }).click()

            await expect(input).toHaveAttribute('type', 'password')
        }
    })

    test('should reject passwords shorter than 8 characters', async ({ page }) => {
        let requestSent = false

        await page.route('**/api/auth/change-password', async (route) => {
            requestSent = true
            await route.fulfill({ json: { passwordChanged: true } })
        })

        await currentPasswordField(page).fill('old-password')
        await newPasswordField(page).pressSequentially('1234567')
        await confirmPasswordField(page).fill('1234567')

        await page.getByRole('button', { name: 'Change password' }).click()

        // The browser focuses the first invalid field when it blocks submission.
        await expect(newPasswordField(page)).toBeFocused()
        expect(
            await newPasswordField(page).evaluate(
                (input: HTMLInputElement) => input.validity.tooShort,
            ),
        ).toBe(true)
        await expect(newPasswordField(page)).toHaveValue('1234567')
        expect(requestSent).toBe(false)
    })

    test('should limit new password to 1024 characters', async ({ page }) => {
        const longPassword = 'a'.repeat(1025)

        await newPasswordField(page).fill(longPassword)

        await expect(newPasswordField(page)).toHaveAttribute('maxlength', '1024')
        await expect(newPasswordField(page)).toHaveValue('a'.repeat(1024))
    })

    test('should reject passwords that do not match', async ({ page }) => {
        let requestSent = false

        await page.route('**/api/auth/change-password', async (route) => {
            requestSent = true
            await route.continue()
        })

        await currentPasswordField(page).fill('old-password')
        await newPasswordField(page).fill('new-password-123')
        await confirmPasswordField(page).fill('different-password')

        await page.getByRole('button', { name: 'Change password' }).click()

        await expect(
            page.getByText('New passwords do not match.'),
        ).toBeVisible()

        expect(requestSent).toBe(false)
    })

    test('should reject the same current and new password', async ({ page }) => {
        let requestSent = false

        await page.route('**/api/auth/change-password', async (route) => {
            requestSent = true
            await route.continue()
        })

        await currentPasswordField(page).fill('same-password-123')
        await newPasswordField(page).fill('same-password-123')
        await confirmPasswordField(page).fill('same-password-123')

        await page.getByRole('button', { name: 'Change password' }).click()

        await expect(
            page.getByText(
                'New password must be different from the current password.',
            ),
        ).toBeVisible()

        expect(requestSent).toBe(false)
    })

    test('should change password successfully', async ({ page }) => {
        let requestBody: unknown

        await page.route('**/api/auth/change-password', async (route) => {
            requestBody = route.request().postDataJSON()

            await route.fulfill({
                status: 200,
                json: {
                    passwordChanged: true,
                },
            })
        })

        await currentPasswordField(page).fill('old-password-123')
        await newPasswordField(page).fill('new-password-123')
        await confirmPasswordField(page).fill('new-password-123')

        await page.getByRole('button', { name: 'Change password' }).click()

        await expect.poll(() => requestBody).toEqual({
            currentPassword: 'old-password-123',
            newPassword: 'new-password-123',
        })

        await expect(
            page.getByText('Password changed successfully.'),
        ).toBeVisible()

        await expect(currentPasswordField(page)).toHaveValue('')
        await expect(newPasswordField(page)).toHaveValue('')
        await expect(confirmPasswordField(page)).toHaveValue('')
    })

    test('should display API error when password change fails', async ({
                                                                           page,
                                                                       }) => {
        await page.route('**/api/auth/change-password', async (route) => {
            await route.fulfill({
                status: 400,
                json: {
                    message: 'Current password is incorrect.',
                },
            })
        })

        await currentPasswordField(page).fill('wrong-password')
        await newPasswordField(page).fill('new-password-123')
        await confirmPasswordField(page).fill('new-password-123')

        await page.getByRole('button', { name: 'Change password' }).click()

        await expect(
            page.getByText('Current password is incorrect.'),
        ).toBeVisible()
    })

    test('should disable submit button while saving', async ({ page }) => {
        await page.route('**/api/auth/change-password', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 300))

            await route.fulfill({
                status: 200,
                json: {
                    passwordChanged: true,
                },
            })
        })

        await currentPasswordField(page).fill('old-password-123')
        await newPasswordField(page).fill('new-password-123')
        await confirmPasswordField(page).fill('new-password-123')

        await page.getByRole('button', { name: 'Change password' }).click()

        await expect(
            page.getByRole('button', { name: 'Updating...' }),
        ).toBeDisabled()
    })
})
