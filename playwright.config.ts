import { defineConfig, devices } from '@playwright/test'

/**
 * Requires the backend stack to already be running
 * (`docker compose up -d` in pentest-api/pentestflow-api) with the seeded
 * admin@example.com / password123 account -- Playwright only manages the
 * frontend dev server here, not the FastAPI/Postgres/Redis/ZAP stack.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  // 1 retry everywhere, not just CI: confirmed Turbopack dev-mode
  // "filesystem cache compaction" pauses (up to 2.4min observed) can push a
  // single request past even a generous timeout during a long run. A
  // production build wouldn't have this; retrying is cheaper than that
  // switch for local iteration.
  retries: 1,
  workers: 1,
  reporter: [['list']],
  // Turbopack dev mode compiles routes on demand and periodically pauses
  // for multi-second/minute "filesystem cache compaction" -- a cold hit on
  // a not-yet-compiled page can take several seconds even though the page
  // itself is fine (confirmed: subsequent loads are 100-700ms). A higher
  // default absorbs that dev-only variance instead of flaking assertions.
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /global\.setup\.ts/ },
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'e2e/.auth/user.json',
      },
      dependencies: ['setup'],
      testIgnore: /auth\.spec\.ts/,
    },
    {
      name: 'chromium-unauthenticated',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /auth\.spec\.ts/,
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
