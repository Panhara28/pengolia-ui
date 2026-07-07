import { test as setup, expect } from '@playwright/test'

const AUTH_FILE = 'e2e/.auth/user.json'

// Logs in once and saves the resulting httpOnly session cookies to disk so
// every other spec (except auth.spec.ts, which specifically tests the login
// UI itself) starts already authenticated -- avoids burning through the
// login rate limit (10/minute per IP) across a full test run.
setup('authenticate as seeded admin', async ({ page }) => {
  await page.goto('/login')
  await page.fill('#email', 'admin@example.com')
  await page.fill('#password', 'password123')
  await page.click('button[type=submit]')
  await page.waitForURL('**/dashboard')
  await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible()

  await page.context().storageState({ path: AUTH_FILE })
})
