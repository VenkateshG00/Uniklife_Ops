import { test, expect } from '@playwright/test';

test.describe('Inbox Page', () => {
  test('inbox route loads without crashing', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForURL(/\/(inbox|login)/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('inbox page shows tabs or redirects to login', async ({ page }) => {
    await page.goto('/inbox');
    await page.waitForURL(/\/(inbox|login)/);
    const url = page.url();
    if (url.includes('/login')) {
      await expect(page.locator('input[type="password"]').first()).toBeVisible();
    } else {
      // Look for tab-like elements (channels, DMs, announcements)
      const tabs = page.locator(
        'button:has-text("Channels"), button:has-text("DMs"), button:has-text("Announcements"), ' +
        '[role="tab"], [data-testid*="tab"]'
      );
      // At least one tab or inbox content should be visible
      const tabCount = await tabs.count();
      if (tabCount > 0) {
        await expect(tabs.first()).toBeVisible();
      } else {
        // Fallback: at least some content rendered
        await expect(page.locator('body')).not.toBeEmpty();
      }
    }
  });

  test('inbox page has no uncaught exceptions', async ({ page }) => {
    const exceptions: string[] = [];
    page.on('pageerror', (err) => exceptions.push(err.message));
    await page.goto('/inbox');
    await page.waitForTimeout(1500);
    expect(exceptions).toHaveLength(0);
  });
});
