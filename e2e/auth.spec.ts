import { test, expect } from '@playwright/test'

test.describe('auth', () => {
  test('root redirects to /login when unauthenticated', async ({ page }) => {
    await page.goto('/')
    await page.waitForURL('**/login')
  })

  test('visiting a protected page while unauthenticated redirects to /login', async ({ page }) => {
    await page.goto('/dashboard')
    await page.waitForURL('**/login')
  })

  test('shows an inline error on invalid credentials and does not redirect', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', 'admin@example.com')
    await page.fill('#password', 'not-the-right-password')
    await page.click('button[type=submit]')

    await expect(page.getByText(/invalid email or password/i)).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('logs in successfully and reaches the dashboard with real data', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', 'admin@example.com')
    await page.fill('#password', 'password123')
    await page.click('button[type=submit]')

    await page.waitForURL('**/dashboard')
    await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible()
    await expect(page.getByText('Total Findings')).toBeVisible()
  })

  test('auth cookies are httpOnly and invisible to JS', async ({ page, context }) => {
    await page.goto('/login')
    await page.fill('#email', 'admin@example.com')
    await page.fill('#password', 'password123')
    await page.click('button[type=submit]')
    await page.waitForURL('**/dashboard')

    const cookies = await context.cookies('http://localhost:8000')
    const access = cookies.find((c) => c.name === 'access_token')
    const refresh = cookies.find((c) => c.name === 'refresh_token')
    expect(access?.httpOnly).toBe(true)
    expect(refresh?.httpOnly).toBe(true)

    const jsVisibleCookies = await page.evaluate(() => document.cookie)
    expect(jsVisibleCookies).not.toContain('access_token')
    expect(jsVisibleCookies).not.toContain('refresh_token')
  })

  test('logout clears the session and redirects to /login', async ({ page, context }) => {
    await page.goto('/login')
    await page.fill('#email', 'admin@example.com')
    await page.fill('#password', 'password123')
    await page.click('button[type=submit]')
    await page.waitForURL('**/dashboard')

    await page.locator('header button').last().click()
    await page.getByRole('button', { name: /sign out/i }).click()
    await page.waitForURL('**/login')

    const cookies = await context.cookies('http://localhost:8000')
    expect(cookies.find((c) => c.name === 'access_token')).toBeUndefined()
    expect(cookies.find((c) => c.name === 'refresh_token')).toBeUndefined()

    // Session is really gone, not just a client-side redirect.
    await page.goto('/dashboard')
    await page.waitForURL('**/login')
  })
})
