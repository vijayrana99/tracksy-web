import { describe, it, expect, vi } from 'vitest'
import { ruleInMeetingDistraction, ruleFocusBlockActiveDrift, RuleContext } from '@/lib/ai/rules'

describe('AI Rules Unit Tests', () => {
    const mockNow = new Date('2024-03-02T10:00:00Z')

    describe('ruleInMeetingDistraction', () => {
        it('should return a suggestion when on a distracting domain during a meeting', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'facebook.com',
                upcomingEvents: [
                    {
                        title: 'Team Sync',
                        startsAt: new Date('2024-03-02T09:55:00Z'),
                        endsAt: new Date('2024-03-02T10:30:00Z'),
                        isBusy: true
                    }
                ]
            }

            const result = await ruleInMeetingDistraction(ctx as RuleContext)
            expect(result).not.toBeNull()
            expect(result?.ruleId).toBe('IN_MEETING_DISTRACTION')
            expect(result?.title).toBe('In a meeting?')
            expect(result?.body).toContain('Team Sync')
        })

        it('should return null if no meeting is active', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'facebook.com',
                upcomingEvents: []
            }

            const result = await ruleInMeetingDistraction(ctx as RuleContext)
            expect(result).toBeNull()
        })

        it('should return null if domain is not distracting', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'docs.google.com',
                upcomingEvents: [
                    {
                        title: 'Team Sync',
                        startsAt: new Date('2024-03-02T09:55:00Z'),
                        endsAt: new Date('2024-03-02T10:30:00Z'),
                        isBusy: true
                    }
                ]
            }

            const result = await ruleInMeetingDistraction(ctx as RuleContext)
            expect(result).toBeNull()
        })
    })

    describe('ruleFocusBlockActiveDrift', () => {
        it('should return a suggestion when on a blocked domain during a focus block', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'youtube.com',
                activeFocusBlock: {
                    label: 'Deep Work',
                    blockedDomains: ['youtube.com'],
                    intentText: 'Write tests'
                }
            }

            const result = await ruleFocusBlockActiveDrift(ctx as RuleContext)
            expect(result).not.toBeNull()
            expect(result?.ruleId).toBe('FOCUS_BLOCK_ACTIVE_DRIFT')
            expect(result?.body).toContain('Write tests')
            expect(result?.body).toContain('youtube.com')
        })

        it('should fallback to label if intentText is missing', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'youtube.com',
                activeFocusBlock: {
                    label: 'Hard Coding',
                    blockedDomains: ['youtube.com'],
                    intentText: null
                }
            }

            const result = await ruleFocusBlockActiveDrift(ctx as RuleContext)
            expect(result?.body).toContain('Hard Coding')
        })

        it('should return null if domain is not blocked', async () => {
            const ctx: Partial<RuleContext> = {
                now: mockNow,
                triggerDomain: 'github.com',
                activeFocusBlock: {
                    label: 'Deep Work',
                    blockedDomains: ['youtube.com']
                }
            }

            const result = await ruleFocusBlockActiveDrift(ctx as RuleContext)
            expect(result).toBeNull()
        })
    })
})
