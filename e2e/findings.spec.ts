import { test, expect } from '@playwright/test'

test.describe('findings', () => {
  test('loads the findings list without error and filters by severity', async ({ page }) => {
    await page.goto('/findings')
    await expect(page.getByRole('heading', { name: 'Findings' })).toBeVisible()

    const bodyText = await page.locator('body').innerText()
    expect(bodyText).not.toMatch(/something went wrong|failed to fetch/i)

    await page.getByRole('button', { name: /^Critical \(\d+\)$/ }).click()
    await expect(page).toHaveURL(/severity=Critical/)
  })

  test('opens a finding detail panel and updates its status', async ({ page }) => {
    await page.goto('/findings')

    const firstFinding = page.locator('button').filter({ has: page.locator('h3') }).first()
    const hasFindings = (await firstFinding.count()) > 0
    test.skip(!hasFindings, 'No findings exist yet in this environment to open a detail panel for')

    await firstFinding.click()
    await expect(page.getByText('Status').first()).toBeVisible()

    const statusSelect = page.locator('select')
    await statusSelect.selectOption('In Review')
    await expect(page.getByText('Finding status updated')).toBeVisible()
  })
})
