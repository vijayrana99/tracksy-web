export interface DateRangeResult {
  from: string
  to: string
  prevFrom: string
  prevTo: string
}

export interface ParsedRange {
  type: 'preset' | 'custom'
  value: string
  from?: string
  to?: string
}

const STORAGE_KEY = 'tracksy-date-range'

export function parseRangeValue(value: string): ParsedRange {
  if (value.startsWith('custom')) {
    const params = new URLSearchParams(value.replace('custom&', ''))
    return {
      type: 'custom',
      value,
      from: params.get('from') || undefined,
      to: params.get('to') || undefined,
    }
  }
  return { type: 'preset', value }
}

export function getDateRange(rangeValue: string): DateRangeResult {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const parsed = parseRangeValue(rangeValue)

  let from: Date
  let to: Date = today
  let days: number

  if (parsed.type === 'custom' && parsed.from && parsed.to) {
    from = new Date(parsed.from)
    to = new Date(parsed.to)
    const diffTime = Math.abs(to.getTime() - from.getTime())
    days = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  } else {
    switch (parsed.value) {
      case '1d':
        from = new Date(today)
        days = 0
        break
      case '7d':
        days = 7
        from = new Date(today)
        from.setDate(from.getDate() - days)
        break
      case '15d':
        days = 15
        from = new Date(today)
        from.setDate(from.getDate() - days)
        break
      case '30d':
        days = 30
        from = new Date(today)
        from.setDate(from.getDate() - days)
        break
      default:
        from = new Date(today)
        days = 0
    }
  }

  const prevFrom = new Date(from)
  prevFrom.setDate(prevFrom.getDate() - days)
  const prevTo = new Date(from)
  prevTo.setDate(prevTo.getDate() - 1)

  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
    prevFrom: prevFrom.toISOString().split('T')[0],
    prevTo: prevTo.toISOString().split('T')[0],
  }
}

export function getDateRangeLabel(rangeValue: string): string {
  const parsed = parseRangeValue(rangeValue)
  
  if (parsed.type === 'custom' && parsed.from && parsed.to) {
    const fromDate = new Date(parsed.from)
    const toDate = new Date(parsed.to)
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
    return `${fromDate.toLocaleDateString('en-US', options)} - ${toDate.toLocaleDateString('en-US', options)}`
  }

  const labels: Record<string, string> = {
    '1d': 'Today',
    '7d': 'Last 7 days',
    '15d': 'Last 15 days',
    '30d': 'Last 30 days',
  }
  
  return labels[parsed.value] || 'Custom'
}

export function saveDateRangeToStorage(value: string): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch (e) {
      console.error('Failed to save date range to localStorage:', e)
    }
  }
}

export function loadDateRangeFromStorage(): string | null {
  if (typeof window !== 'undefined') {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch (e) {
      console.error('Failed to load date range from localStorage:', e)
    }
  }
  return null
}

export function getDefaultDateRange(): string {
  return '1d'
}

export function buildDateRangeUrl(rangeValue: string): string {
  const parsed = parseRangeValue(rangeValue)
  
  if (parsed.type === 'custom' && parsed.from && parsed.to) {
    return `?range=custom&from=${parsed.from}&to=${parsed.to}`
  }
  
  return `?range=${parsed.value}`
}
