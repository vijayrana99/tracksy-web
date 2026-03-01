import { test, expect } from '@playwright/test';

test.describe('Dashboard Verification', () => {
    test('E2E-DASH-001: should display dashboard stats after login', async ({ page }) => {
        const email = `e2e-dash-${Date.now()}@example.com`;
        const password = 'Password123!';

        // Register and login
        await page.goto('/register');
        await page.fill('#fullName', 'Dash User');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.fill('#confirmPassword', password);
        await page.click('button[type="submit"]');

        // Wait for dashboard redirect
        await page.waitForURL(/\/dashboard|^\/$/);
        if (page.url().endsWith('/')) {
            await page.goto('/dashboard');
        }

        // Verify stats cards are present (based on labels in dashboard/page.tsx)
        await expect(page.locator('text=Total Time Today')).toBeVisible();
        await expect(page.locator('text=Sites Visited')).toBeVisible();
        await expect(page.locator('text=Total Sessions')).toBeVisible();
    });

    test('E2E-DASH-002: should show empty state when no data exists', async ({ page }) => {
        // Same as above but verify 0 values
        const email = `e2e-empty-${Date.now()}@example.com`;
        await page.goto('/register');
        await page.fill('#fullName', 'Empty User');
        await page.fill('#email', email);
        await page.fill('#password', 'Password123!');
        await page.fill('#confirmPassword', 'Password123!');
        await page.click('button[type="submit"]');

        await page.waitForURL(/\/dashboard|^\/$/);
        if (page.url().endsWith('/')) {
            await page.goto('/dashboard');
        }

        // Total Time Today should be 0s or empty
        await expect(page.locator('text=Total Time Today').locator('xpath=..').locator('text=0s')).toBeVisible();
    });
});
