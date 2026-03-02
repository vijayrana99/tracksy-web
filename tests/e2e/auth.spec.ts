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
        await expect(page).toHaveURL(/.*dashboard/, { timeout: 30000 });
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
        const email = `e2e-login-${Math.random().toString(36).substring(7)}@example.com`;
        const password = 'Password123!';

        // Step 1: Register
        await page.goto('/register');
        await page.fill('#fullName', 'Login Test User');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.fill('#confirmPassword', password);
        await page.click('button[type="submit"]');

        // Wait for successful registration redirect to dashboard
        await expect(page).toHaveURL(/.*dashboard/, { timeout: 30000 });

        // Step 2: Logout (clear cookies)
        await page.context().clearCookies();

        // Step 3: Login
        await page.goto('/login');
        await page.fill('#email', email);
        await page.fill('#password', password);
        await page.click('button[type="submit"]');

        await expect(page).toHaveURL(/.*dashboard/, { timeout: 30000 });
    });

    test('E2E-LOGIN-002: should show error for invalid credentials', async ({ page }) => {
        await page.goto('/login');
        await page.fill('#email', 'nonexistent@example.com');
        await page.fill('#password', 'WrongPassword123!');
        await page.click('button[type="submit"]');

        // Check for common error strings including the one from our API
        const error = page.locator('div:has-text("Invalid credentials"), div:has-text("Login failed"), div:has-text("Invalid email or password")').first();
        await expect(error).toBeVisible();
    });
});
