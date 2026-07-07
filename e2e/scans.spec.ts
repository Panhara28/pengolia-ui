import { test, expect } from '@playwright/test'

// Full scans (using local dev servers as the target, e.g. localhost:3000)
// take 60-90s for ZAP to complete -- this suite only asserts the flow reaches
// a running/queued scan detail page with real polling, not full completion.
test.describe('scans', () => {
  let projectName: string

  test.beforeEach(async ({ page }) => {
    // Fresh project per test via the UI itself (not a direct API call) so
    // this suite only depends on the frontend, matching every other spec.
    projectName = `Scan Test Project ${Date.now()}`
    await page.goto('/projects')
    await page.getByRole('button', { name: 'New Project' }).click()
    const dialog = page.locator('.fixed.inset-0')
    await dialog.locator('input').nth(0).fill(projectName)
    await dialog.locator('input[type="url"]').fill('http://localhost:3000')
    await dialog.locator('input[type="checkbox"]').check()
    await dialog.getByRole('button', { name: 'Create Project' }).click()
    await expect(page.getByText(projectName)).toBeVisible()
  })

  test.afterEach(async ({ page }) => {
    await page.goto('/projects')
    const card = page.locator('.bg-card').filter({ hasText: projectName })
    if (await card.count()) {
      await card.getByRole('button').last().click()
      await page.getByRole('button', { name: 'Delete' }).click()
    }
  })

  test('starts a passive baseline scan and reaches a live scan detail page', async ({ page }) => {
    await page.goto('/scans/new')
    await page.getByRole('button', { name: new RegExp(projectName) }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()

    await page.getByText('Passive Baseline Scan', { exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()

    await page.getByRole('button', { name: 'Next', exact: true }).click() // OWASP categories: keep default (all selected)
    await page.getByRole('button', { name: 'Next', exact: true }).click() // Authentication: skipped for passive scans

    await page.locator('input[type=checkbox]').last().check() // scope confirmation
    await page.getByRole('button', { name: 'Start Scan' }).click()

    await page.waitForURL(/\/scans\/[0-9a-f-]+$/)
    await expect(page.getByRole('heading', { name: /Scan Passive Baseline Scan/ })).toBeVisible()
    await expect(page.getByText(/Queued|Running/).first()).toBeVisible()
  })

  test('cancels a running scan from the scans list', async ({ page }) => {
    await page.goto('/scans/new')
    await page.getByRole('button', { name: new RegExp(projectName) }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByText('Passive Baseline Scan', { exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.locator('input[type=checkbox]').last().check()
    await page.getByRole('button', { name: 'Start Scan' }).click()
    await page.waitForURL(/\/scans\/[0-9a-f-]+$/)

    await page.goto('/scans')
    const row = page.locator('tr').filter({ hasText: 'Passive Baseline Scan' }).first()
    await row.getByTitle('Cancel scan').click()
    await page.getByRole('button', { name: 'Cancel Scan', exact: true }).click()

    await expect(page.getByText('Scan cancelled')).toBeVisible()
  })
})
