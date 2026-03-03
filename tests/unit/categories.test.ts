import { expect, test, describe } from 'vitest'
import { getCategoryForDomain } from '@/lib/utils/categories'

describe('getCategoryForDomain', () => {
    test('matches direct domains', () => {
        expect(getCategoryForDomain('github.com')).toBe('Work')
        expect(getCategoryForDomain('youtube.com')).toBe('Entertainment')
        expect(getCategoryForDomain('instagram.com')).toBe('Social')
        expect(getCategoryForDomain('stackoverflow.com')).toBe('Education')
        expect(getCategoryForDomain('nytimes.com')).toBe('News')
    })

    test('matches subdomains', () => {
        expect(getCategoryForDomain('mail.google.com')).toBe('Work')
        expect(getCategoryForDomain('docs.google.com')).toBe('Work')
        expect(getCategoryForDomain('support.slack.com')).toBe('Work')
    })

    test('regex fallbacks work', () => {
        expect(getCategoryForDomain('my-notion-page.so')).toBe('Work')
        expect(getCategoryForDomain('random-wiki.org')).toBe('Education')
    })

    test('returns Other for unknown domains', () => {
        expect(getCategoryForDomain('unknown-site.xyz')).toBe('Other')
    })

    test('handles case insensitivity', () => {
        expect(getCategoryForDomain('GITHUB.COM')).toBe('Work')
        expect(getCategoryForDomain('YouTube.com')).toBe('Entertainment')
    })
})
