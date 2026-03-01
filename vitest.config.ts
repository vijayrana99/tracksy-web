import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        setupFiles: ['./tests/setup.ts'],
        exclude: [
            'tests/e2e/**',
            '**/node_modules/**',
            '**/dist/**',
        ],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            exclude: [
                'node_modules/**',
                '.next/**',
                'tests/**',
                'playwright.config.ts',
                'vitest.config.ts',
                'drizzle.config.ts',
                'postcss.config.js',
                'tailwind.config.ts',
                'next.config.ts',
                'scripts/**',
            ],
            thresholds: {
                lines: 70,
                functions: 70,
                branches: 65,
            },
        },
        pool: 'forks',
        testTimeout: 30000,
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, '.'),
        },
    },
});
