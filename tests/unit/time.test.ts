import { expect, test, describe } from 'vitest'
import { formatDuration } from '@/lib/utils/time'

describe('formatDuration', () => {
    test('formats seconds', () => {
        expect(formatDuration(45)).toBe('45s')
    })

    test('formats minutes and seconds', () => {
        expect(formatDuration(125)).toBe('2m 5s')
        expect(formatDuration(3599)).toBe('59m 59s')
    })

    test('formats hours and minutes', () => {
        expect(formatDuration(3600)).toBe('1h 0m')
        expect(formatDuration(7265)).toBe('2h 1m')
    })
})
