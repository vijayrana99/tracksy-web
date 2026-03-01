import { test, expect } from '@playwright/test';

test.describe('Registration Flow', () => {
    test('E2E-REG-001: should register a new user successfully', async ({ page }) => {
        const email = `e2e-register-${Date.now()}@example.com`;

        await page.goto('/register');

        await page.fill('#fullName', 'E2E User');
        await page.fill('#email', email);
        await page.fill('#password', 'Password123!');
        await page.fill('#confirmPassword', 'Password123!');

        await page.click('button[type="submit"]');

        // Should redirect to root (which might redirect to dashboard if logged in)
        await expect(page).toHaveURL(/\//);
    });

    test('E2E-REG-002: should show error if passwords do not match', async ({ page }) => {
        await page.goto('/register');

        await page.fill('#fullName', 'E2E User');
        await page.fill('#email', 'mismatch@example.com');
        await page.fill('#password', 'Password123!');
        await page.fill('#confirmPassword', 'Different123!');

        await page.click('button[type="submit"]');

        const error = page.locator('text=Passwords do not match');
        await expect(error).toBeVisible();
    });
});

test.describe('Login Flow', () => {
    test('E2E-LOGIN-001: should login successfully with valid credentials', async ({ page }) => {
        // Note: This assumes a user exists. In a real E2E environment, 
        // we might seed the DB or register first.
        // For this demonstration, we'll try to register a user specifically for this test
        const email = `e2e-login-${Date.now()}@example.com`;
        const password = 'Password123!';

        // Step 1: Register
        await page.goto('/register');
        await page.fill('#fullName', 'Login Test User');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.fill('#confirmPassword', password);
        await page.click('button[type="submit"]');
        await page.waitForURL(/\//);

        // Step 2: Logout (if there's a logout button, otherwise clear cookies)
        await page.context().clearCookies();

        // Step 3: Login
        await page.goto('/login');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.click('button[type="submit"]');

        await expect(page).toHaveURL(/\/dashboard/);
    });

    test('E2E-LOGIN-002: should show error for invalid credentials', async ({ page }) => {
        await page.goto('/login');
        await page.fill('#email', 'nonexistent@example.com');
        await page.fill('#password', 'WrongPassword123!');
        await page.click('button[type="submit"]');

        const error = page.locator('text=Login failed|Invalid email or password');
        await expect(error).toBeVisible();
    });
});
