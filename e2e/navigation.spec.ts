import { test, expect } from '@playwright/test';

const routes = [
  { path: '/', name: 'Dashboard' },
  { path: '/tasks', name: 'Tasks' },
  { path: '/calendar', name: 'Calendar' },
  { path: '/events', name: 'Events' },
  { path: '/operations', name: 'Operations' },
  { path: '/reports', name: 'Reports' },
  { path: '/hrms', name: 'HRMS' },
  { path: '/masters', name: 'Masters' },
  { path: '/inbox', name: 'Inbox' },
  { path: '/docs', name: 'Docs' },
  { path: '/lms', name: 'LMS' },
  { path: '/support', name: 'Support' },
];

test.describe('Navigation — all routes load', () => {
  for (const route of routes) {
    test(`${route.name} (${route.path}) loads without error`, async ({ page }) => {
      const exceptions: string[] = [];
      page.on('pageerror', (err) => exceptions.push(err.message));

      await page.goto(route.path);
      // Should either stay on the route or redirect to login
      await page.waitForTimeout(1000);
      await expect(page.locator('body')).not.toBeEmpty();
      expect(exceptions).toHaveLength(0);
    });
  }
});
