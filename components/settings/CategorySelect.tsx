'use client'

interface CategorySelectProps {
  value: string
  onChange: (category: string) => void
  disabled?: boolean
}

const categories = [
  { value: 'work', label: 'Work', color: 'bg-blue-500' },
  { value: 'social', label: 'Social', color: 'bg-purple-500' },
  { value: 'news', label: 'News', color: 'bg-yellow-500' },
  { value: 'entertainment', label: 'Entertainment', color: 'bg-pink-500' },
  { value: 'shopping', label: 'Shopping', color: 'bg-green-500' },
  { value: 'health', label: 'Health', color: 'bg-red-500' },
  { value: 'other', label: 'Other', color: 'bg-gray-500' },
]

export function CategorySelect({ value, onChange, disabled }: CategorySelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`
        w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100
        focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500
        transition-colors appearance-none cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
    >
      <option value="">Select category</option>
      {categories.map((cat) => (
        <option key={cat.value} value={cat.value}>
          {cat.label}
        </option>
      ))}
    </select>
  )
}

interface CategoryBadgeProps {
  category: string
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  const categoryMap = categories.find(c => c.value === category)
  
  if (!categoryMap) return null

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium text-white ${categoryMap.color}`}>
      {categoryMap.label}
    </span>
  )
}

export { categories }
