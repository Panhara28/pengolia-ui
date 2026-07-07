import { test, expect } from '@playwright/test'

test.describe('projects', () => {
  test('creates a project and it appears in the list, then deletes it', async ({ page }) => {
    const projectName = `E2E Test Project ${Date.now()}`

    await page.goto('/projects')
    await page.getByRole('button', { name: 'New Project' }).click()

    const dialog = page.locator('.fixed.inset-0')
    await expect(dialog.getByRole('heading', { name: 'New Project' })).toBeVisible()

    await dialog.locator('input').nth(0).fill(projectName)
    await dialog.locator('input[type="url"]').fill('http://localhost:9999')
    await dialog.locator('input[type="checkbox"]').check()
    await dialog.getByRole('button', { name: 'Create Project' }).click()

    await expect(page.getByText(projectName)).toBeVisible()

    // Clean up so repeated runs don't accumulate test projects.
    const card = page.locator('.bg-card').filter({ hasText: projectName })
    await card.getByRole('button').last().click() // trash icon button
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText(projectName)).not.toBeVisible()
  })

  test('shows a field-level error for an unsafe/blocked target URL', async ({ page }) => {
    await page.goto('/projects')
    await page.getByRole('button', { name: 'New Project' }).click()

    const dialog = page.locator('.fixed.inset-0')
    await dialog.locator('input').nth(0).fill(`Blocked Target ${Date.now()}`)
    await dialog.locator('input[type="url"]').fill('http://example.com')
    await dialog.locator('input[type="checkbox"]').check()
    await dialog.getByRole('button', { name: 'Create Project' }).click()

    // Public internet targets are blocked by default (BLOCK_PUBLIC_TARGETS=true).
    await expect(dialog.getByText(/not.*allowed|blocked/i).first()).toBeVisible()
  })
})
