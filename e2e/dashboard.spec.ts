import { test, expect } from '@playwright/test'

test('dashboard loads real KPI data, not mock placeholders', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { name: 'Security Dashboard' })).toBeVisible()

  await expect(page.getByText('Total Findings')).toBeVisible()
  await expect(page.getByText('Critical Issues')).toBeVisible()
  await expect(page.getByText('Average Risk Score')).toBeVisible()

  // Real API data renders a numeric KPI value, not an empty/loading state.
  const totalFindingsGroup = page.getByText('Total Findings').locator('..')
  await expect(totalFindingsGroup.locator('p.text-3xl')).toHaveText(/^\d+$/)
})
