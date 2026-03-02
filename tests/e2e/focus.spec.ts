import { test, expect } from '@playwright/test';

test.describe('Focus Mode & Session Intents', () => {
    test.beforeEach(async ({ page }) => {
        // Register and login before each test
        const email = `e2e-focus-${Math.random().toString(36).substring(7)}@example.com`;
        const password = 'Password123!';

        await page.goto('/register');
        await page.fill('#fullName', 'Focus Tester');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.fill('#confirmPassword', password);
        await page.click('button[type="submit"]');

        await page.waitForURL(/.*dashboard/, { timeout: 60000 });
        await page.goto('/focus', { waitUntil: 'networkidle' });
    });

    test('E2E-FOCUS-001: should start a focus session with an intent', async ({ page }) => {
        const intent = 'Finish the AI test suite';

        await page.fill('#intentInput', intent);

        // Wait for both the block creation and the intent creation
        const [response] = await Promise.all([
            page.waitForResponse(resp => resp.url().includes('/api/ai/intents') && resp.status() === 201),
            page.click('#startFocusBtn')
        ]);

        // Verify active session card is visible and contains the intent
        const activeCard = page.locator('div:has-text("Active Focus Session")').first();
        await expect(activeCard).toBeVisible();
        await expect(activeCard).toContainText(intent);
    });

    test('E2E-FOCUS-002: start button should be disabled for empty intent', async ({ page }) => {
        const startBtn = page.locator('#startFocusBtn');
        await expect(startBtn).toBeDisabled();

        await page.fill('#intentInput', '   ');
        await expect(startBtn).toBeDisabled();

        await page.fill('#intentInput', 'Valid Intent');
        await expect(startBtn).toBeEnabled();
    });
});
