import { test, expect } from '@playwright/test';

test.describe('Tasks Page', () => {
  test('tasks route loads without crashing', async ({ page }) => {
    await page.goto('/tasks');
    // Should either show tasks page or redirect to login
    await page.waitForURL(/\/(tasks|login)/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('tasks page or login page renders visible content', async ({ page }) => {
    await page.goto('/tasks');
    await page.waitForURL(/\/(tasks|login)/);
    const url = page.url();
    if (url.includes('/login')) {
      // Auth redirect — verify login form
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
    } else {
      // Tasks page loaded — check for heading or task-related content
      const heading = page.locator('h1, h2, [data-testid="tasks-header"]');
      await expect(heading.first()).toBeVisible();
    }
  });

  test('tasks page has no uncaught exceptions', async ({ page }) => {
    const exceptions: string[] = [];
    page.on('pageerror', (err) => exceptions.push(err.message));
    await page.goto('/tasks');
    await page.waitForTimeout(1500);
    expect(exceptions).toHaveLength(0);
  });
});
