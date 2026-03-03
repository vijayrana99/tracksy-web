/**
 * Mapping of common domains to productivity categories.
 */
const CATEGORY_MAP: Record<string, string> = {
    // Work / Productivity
    'github.com': 'Work',
    'notion.so': 'Work',
    'linear.app': 'Work',
    'jira.com': 'Work',
    'atlassian.net': 'Work',
    'slack.com': 'Work',
    'figma.com': 'Work',
    'docs.google.com': 'Work',
    'sheets.google.com': 'Work',
    'slides.google.com': 'Work',
    'trello.com': 'Work',
    'zoom.us': 'Work',
    'microsoft.com': 'Work',
    'outlook.com': 'Work',

    // Entertainment
    'youtube.com': 'Entertainment',
    'netflix.com': 'Entertainment',
    'twitch.tv': 'Entertainment',
    'reddit.com': 'Entertainment',
    'disneyplus.com': 'Entertainment',
    'hulu.com': 'Entertainment',
    'spotify.com': 'Entertainment',

    // Social
    'twitter.com': 'Social',
    'x.com': 'Social',
    'facebook.com': 'Social',
    'instagram.com': 'Social',
    'linkedin.com': 'Social',
    'discord.com': 'Social',
    'tiktok.com': 'Social',
    'whatsapp.com': 'Social',

    // Education
    'udemy.com': 'Education',
    'coursera.org': 'Education',
    'stackoverflow.com': 'Education',
    'medium.com': 'Education',
    'dev.to': 'Education',
    'wikipedia.org': 'Education',
    'khanacademy.org': 'Education',

    // News
    'nytimes.com': 'News',
    'bbc.com': 'News',
    'cnn.com': 'News',
    'theverge.com': 'News',
}

/**
 * Returns the likely category for a given domain string.
 */
export function getCategoryForDomain(domain: string): string {
    const d = domain.toLowerCase()

    // Direct match
    if (CATEGORY_MAP[d]) return CATEGORY_MAP[d]

    // Subdomain check (e.g., mail.google.com -> google.com)
    const parts = d.split('.')
    if (parts.length > 2) {
        const parentDomain = parts.slice(-2).join('.')
        if (CATEGORY_MAP[parentDomain]) return CATEGORY_MAP[parentDomain]
    }

    // Regex fallbacks for common patterns if not in map
    if (/github|notion|linear|jira|slack|figma|google/.test(d)) return 'Work'
    if (/youtube|netflix|twitch|reddit|twitter|x\.com/.test(d)) return 'Entertainment'
    if (/instagram|facebook|linkedin|discord|tiktok/.test(d)) return 'Social'
    if (/udemy|coursera|stackoverflow|medium|dev\.to|wiki/.test(d)) return 'Education'
    if (/news|times|post|bbc|cnn/.test(d)) return 'News'

    return 'Other'
}
