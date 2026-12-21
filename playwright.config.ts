import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
  baseURL: 'http://localhost:5187',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: [
    {
      command: 'pnpm --filter api e2e:server',
      url: 'http://localhost:3100/api/docs',
      env: { PORT: '3100' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'pnpm --filter web exec vite --port 5187 --bypass-lock',
      url: 'http://localhost:5187',
      env: { VITE_API_PROXY_TARGET: 'http://localhost:3100' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
