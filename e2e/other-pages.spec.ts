import { test, expect } from '@playwright/test'

const NO_ERROR_TEXT = /something went wrong|failed to fetch|unable to reach/i

test.describe('owasp, reports, tools, settings', () => {
  test('owasp page loads categories and coverage without error', async ({ page }) => {
    await page.goto('/owasp')
    await expect(page.getByRole('heading', { name: 'OWASP Top 10 2021' })).toBeVisible()
    await expect(page.getByText('Coverage Overview')).toBeVisible()
    expect(await page.locator('body').innerText()).not.toMatch(NO_ERROR_TEXT)
  })

  test('reports page loads without error and Generate Report dialog opens', async ({ page }) => {
    await page.goto('/reports')
    await expect(page.getByRole('heading', { name: 'Security Reports' })).toBeVisible()
    expect(await page.locator('body').innerText()).not.toMatch(NO_ERROR_TEXT)

    await page.getByRole('button', { name: 'Generate Report' }).click()
    await expect(page.getByRole('heading', { name: 'Generate Report' })).toBeVisible()
    await page.keyboard.press('Escape')
  })

  test('tools page loads and can open a configure panel', async ({ page }) => {
    await page.goto('/tools')
    await expect(page.getByRole('heading', { name: 'Security Tools' })).toBeVisible()
    expect(await page.locator('body').innerText()).not.toMatch(NO_ERROR_TEXT)

    const configureButtons = page.getByRole('button', { name: 'Configure' })
    if (await configureButtons.count()) {
      await configureButtons.first().click()
      await expect(page.getByText('Configuration')).toBeVisible()
    }
  })

  test('settings page loads security scope and scan defaults', async ({ page }) => {
    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Security Scope' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Scan Defaults' })).toBeVisible()
    expect(await page.locator('body').innerText()).not.toMatch(NO_ERROR_TEXT)
  })

  test('sidebar navigation reaches every private page', async ({ page }) => {
    await page.goto('/dashboard')
    const links: [string, RegExp][] = [
      ['Projects', /\/projects$/],
      ['Scans', /\/scans$/],
      ['Findings', /\/findings$/],
      ['OWASP Top 10', /\/owasp$/],
      ['Reports', /\/reports$/],
      ['Tools', /\/tools$/],
      ['Settings', /\/settings$/],
      ['Dashboard', /\/dashboard$/],
    ]
    for (const [label, urlPattern] of links) {
      await page.getByRole('link', { name: label }).click()
      await expect(page).toHaveURL(urlPattern)
    }
  })
})
