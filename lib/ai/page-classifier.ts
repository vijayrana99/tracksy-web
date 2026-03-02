/**
 * Keyword-based URL category classifier.
 * Used for on-device classification in the extension and server-side validation.
 */

const CATEGORY_PATTERNS: Record<string, RegExp[]> = {
    tutorial: [/tutorial/, /course/, /learn/, /how-to/, /watch.*v=.*learn/i],
    documentation: [/docs?/, /api/, /reference/, /developer\//],
    social_feed: [/feed/, /timeline/, /home$/, /twitter\.com\/home/, /reddit\.com\/?$/],
    news: [/news/, /article/, /(politics|world|business|sport)/],
    video: [/youtube\.com\/watch/, /shorts/, /vimeo\.com\/\d+/],
    product: [/product/, /shop/, /cart/, /checkout/, /amazon\//],
    tool: [/(app|dashboard|console|admin|workspace)/, /figma\.com/, /notion\.so/],
}

export function classifyPageCategory(
    url: string
): { category: string; confidence: number } {
    try {
        const parsed = new URL(url.startsWith('http') ? url : 'https://' + url)
        const fullString = parsed.hostname + parsed.pathname + parsed.search

        for (const [category, patterns] of Object.entries(CATEGORY_PATTERNS)) {
            for (const pattern of patterns) {
                if (pattern.test(fullString)) {
                    return { category, confidence: 85 }
                }
            }
        }

        // If it's a completely invalid formatted string even with https://
        if (!parsed.hostname.includes('.')) {
            return { category: 'other', confidence: 0 }
        }

        return { category: 'other', confidence: 50 }
    } catch {
        return { category: 'other', confidence: 0 }
    }
}
