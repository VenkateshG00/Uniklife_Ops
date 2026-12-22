import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('navigating to / redirects to login or shows dashboard', async ({ page }) => {
    await page.goto('/');
    // Should either show dashboard content or redirect to login
    await page.waitForURL(/\/(login)?$/);
    const url = page.url();
    if (url.includes('/login')) {
      // Auth redirect — login page should be visible
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
    } else {
      // Dashboard loaded — check for key content
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });

  test('dashboard page has no console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto('/');
    await page.waitForTimeout(1000);
    // Filter out expected auth-related errors
    const realErrors = errors.filter(
      (e) => !e.includes('auth') && !e.includes('session') && !e.includes('401')
    );
    expect(realErrors).toHaveLength(0);
  });
});
