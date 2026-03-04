'use client'

import { useState, useRef, useEffect } from 'react'

interface DateRange {
  value: string
  label: string
}

interface DateRangePickerProps {
  value: string
  onChange: (value: string) => void
}

const ranges: DateRange[] = [
  { value: '1d', label: 'Today' },
  { value: '7d', label: 'Last 7d' },
  { value: '15d', label: 'Last 15d' },
  { value: '30d', label: 'Last 30d' },
  { value: 'custom', label: 'Custom' },
]

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedLabel = ranges.find(r => r.value === value)?.label 
    || (value.startsWith('custom') ? 'Custom' : value)

  const handleCustomApply = () => {
    if (customFrom && customTo) {
      onChange(`custom&from=${customFrom}&to=${customTo}`)
      setIsOpen(false)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="flex items-center gap-1 rounded-lg bg-gray-900 p-1">
        {ranges.map((range) => (
          <button
            key={range.value}
            onClick={() => {
              if (range.value === 'custom') {
                setIsOpen(!isOpen)
              } else {
                onChange(range.value)
              }
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              value === range.value || (value.startsWith('custom') && range.value === 'custom')
                ? 'bg-gray-800 text-gray-100'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {range.label}
          </button>
        ))}
      </div>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 p-4 bg-gray-900 border border-gray-800 rounded-xl shadow-xl z-50">
          <h3 className="text-sm font-medium text-gray-200 mb-3">Custom Date Range</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-400 mb-1">From</label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">To</label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setIsOpen(false)}
                className="flex-1 px-3 py-2 text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCustomApply}
                disabled={!customFrom || !customTo}
                className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
