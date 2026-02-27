export function cleanDomain(raw: string): string {
  if (!raw || typeof raw !== 'string') {
    return '';
  }

  let urlString = raw.trim();
  if (!urlString) {
    return '';
  }

  if (!urlString.startsWith('http://') && !urlString.startsWith('https://')) {
    urlString = 'https://' + urlString;
  }

  let hostname: string;
  try {
    const url = new URL(urlString);
    hostname = url.hostname;
  } catch {
    const fallbackUrl = raw.trim().toLowerCase();
    return fallbackUrl.replace(/^www\./, '');
  }

  let cleaned = hostname.toLowerCase();
  cleaned = cleaned.replace(/^www\./, '');

  return cleaned;
}
