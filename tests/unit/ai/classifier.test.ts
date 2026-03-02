import { describe, it, expect } from 'vitest';
import { classifyPageCategory } from '@/lib/ai/page-classifier';

describe('Page Classifier Unit Tests', () => {
    it('AI-CLASS-001: classifies various URLs correctly', () => {
        const testCases = [
            { url: 'https://www.youtube.com/watch?v=123', expected: 'video' },
            { url: 'https://docs.nextjs.org/docs/page', expected: 'documentation' },
            { url: 'https://twitter.com/home', expected: 'social_feed' },
            { url: 'https://www.news.com/politics/article', expected: 'news' },
            { url: 'https://www.amazon.com/product/123', expected: 'product' },
            { url: 'https://app.tracksy.com/dashboard', expected: 'tool' },
            { url: 'https://www.example.com/random', expected: 'other' },
        ];

        for (const { url, expected } of testCases) {
            const result = classifyPageCategory(url);
            expect(result.category).toBe(expected);
            expect(result.confidence).toBeGreaterThan(0);
        }
    });

    it('AI-CLASS-002: handles URLs without protocol', () => {
        const result = classifyPageCategory('docs.example.com');
        expect(result.category).toBe('documentation');
    });

    it('AI-CLASS-003: handles invalid URLs gracefully', () => {
        const result = classifyPageCategory('invalid-url');
        expect(result.category).toBe('other');
        expect(result.confidence).toBe(0);
    });
});
