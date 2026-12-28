import { expect, test } from '@playwright/test'

const user = {
  id: 'user-1',
  username: 'john',
  email: 'john@example.com',
  firstName: 'John',
  lastName: 'Doe',
  role: 'USER',
}

const png = {
  name: 'me.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  ),
}
const avatarApi = '**/api/users/me/avatar'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user } }))
  await page.route('**/api/avatars/*', (route) =>
    route.fulfill({ contentType: 'image/png', body: png.buffer }),
  )
})

test.describe('Profile picture', () => {
  test('uploads a picture without losing unsaved profile edits', async ({ page }) => {
    let method = ''
    let contentType = ''
    await page.route(avatarApi, async (route) => {
      method = route.request().method()
      contentType = route.request().headers()['content-type']
      await route.fulfill({ json: { avatar: { id: 'avatar-1' } } })
    })
    await page.goto('/settings')
    await page.getByLabel('First name').fill('Jane')

    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Upload photo' }).click()
    await (await chooser).setFiles(png)

    await expect(page.getByText('Profile picture updated.')).toBeVisible()
    await expect(page.locator('img[src="/api/avatars/avatar-1"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Change photo' })).toBeVisible()
    await expect(page.getByLabel('First name')).toHaveValue('Jane')
    expect(method).toBe('PUT')
    expect(contentType).toContain('multipart/form-data')
  })

  test('removes the picture', async ({ page }) => {
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({ json: { user: { ...user, avatar: { id: 'avatar-1' } } } }),
    )
    let method = ''
    await page.route(avatarApi, async (route) => {
      method = route.request().method()
      await route.fulfill({ status: 204 })
    })
    await page.goto('/settings')
    await expect(page.locator('img[src="/api/avatars/avatar-1"]')).toBeVisible()

    await page.getByRole('button', { name: 'Remove photo' }).click()

    await expect(page.getByText('Profile picture removed.')).toBeVisible()
    await expect(page.locator('img[src^="/api/avatars/"]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Remove photo' })).toHaveCount(0)
    expect(method).toBe('DELETE')
  })

  for (const [title, file, message] of [
    [
      'an unsupported type',
      { name: 'me.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') },
      'Choose a JPG, PNG, or WebP image.',
    ],
    [
      'a broken image',
      { name: 'me.png', mimeType: 'image/png', buffer: Buffer.from('not an image') },
      'This image could not be read. Please choose another one.',
    ],
  ] as const) {
    test(`rejects ${title} before uploading`, async ({ page }) => {
      let requestSent = false
      await page.route(avatarApi, async (route) => {
        requestSent = true
        await route.fulfill({ json: { avatar: { id: 'avatar-1' } } })
      })
      await page.goto('/settings')
      await page.getByLabel('Profile picture file').setInputFiles(file)

      await expect(page.getByText(message)).toBeVisible()
      expect(requestSent).toBe(false)
    })
  }

  test('shows an API error and keeps the current state', async ({ page }) => {
    await page.route(avatarApi, (route) =>
      route.fulfill({ status: 413, json: { message: 'File too large' } }),
    )
    await page.goto('/settings')
    await page.getByLabel('Profile picture file').setInputFiles(png)

    await expect(page.getByText('File too large')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Upload photo' })).toBeEnabled()
  })
})
