'use client'

import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import './DatePicker.css'
import { Calendar, X } from 'lucide-react'

interface DatePickerProps {
    value: string
    onChange: (value: string) => void
    placeholder?: string
    minDate?: Date
    maxDate?: Date
}

export function DatePickerInput({
    value,
    onChange,
    placeholder = 'Select date',
    minDate,
    maxDate,
}: DatePickerProps) {
    // Convert string value (YYYY-MM-DD) to Date object
    const selectedDate = value ? new Date(value) : null

    // Handle date change - convert Date to YYYY-MM-DD string
    const handleChange = (date: Date | null) => {
        if (date) {
            // Format as YYYY-MM-DD
            const year = date.getFullYear()
            const month = String(date.getMonth() + 1).padStart(2, '0')
            const day = String(date.getDate()).padStart(2, '0')
            onChange(`${year}-${month}-${day}`)
        } else {
            onChange('')
        }
    }

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation()
        onChange('')
    }

    const handleToday = () => {
        const today = new Date()
        const year = today.getFullYear()
        const month = String(today.getMonth() + 1).padStart(2, '0')
        const day = String(today.getDate()).padStart(2, '0')
        onChange(`${year}-${month}-${day}`)
    }

    return (
        <div className="relative">
            <DatePicker
                selected={selectedDate}
                onChange={handleChange}
                placeholderText={placeholder}
                minDate={minDate}
                maxDate={maxDate}
                dateFormat="yyyy-MM-dd"
                showPopperArrow={false}
                popperClassName="react-datepicker-dark"
                wrapperClassName="w-full"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                yearDropdownItemNumber={10}
                scrollableYearDropdown
                portalId="datepicker-portal"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-16 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                renderCustomHeader={({
                    date,
                    decreaseMonth,
                    increaseMonth,
                    prevMonthButtonDisabled,
                    nextMonthButtonDisabled,
                }) => (
                    <div className="flex items-center justify-between px-2 py-2">
                        <button
                            onClick={decreaseMonth}
                            disabled={prevMonthButtonDisabled}
                            className="p-1 rounded hover:bg-gray-700 disabled:opacity-50 text-gray-300"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <span className="text-sm font-medium text-gray-100">
                            {date.toLocaleString('default', { month: 'long', year: 'numeric' })}
                        </span>
                        <button
                            onClick={increaseMonth}
                            disabled={nextMonthButtonDisabled}
                            className="p-1 rounded hover:bg-gray-700 disabled:opacity-50 text-gray-300"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                )}
            >
                <div className="border-t border-gray-700 p-2 flex gap-2">
                    <button
                        type="button"
                        onClick={handleToday}
                        className="flex-1 px-3 py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                    >
                        Today
                    </button>
                </div>
            </DatePicker>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="p-1 rounded hover:bg-gray-700 text-gray-500 hover:text-gray-300 transition-colors"
                        title="Clear date"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
                <Calendar className="h-4 w-4 text-gray-500 pointer-events-none" />
            </div>
        </div>
    )
}

interface DateTimePickerProps extends Omit<DatePickerProps, 'onChange'> {
    onChange: (value: string) => void
}

export function DateTimePickerInput({
    value,
    onChange,
    placeholder = 'Select date & time',
    minDate,
    maxDate,
}: DateTimePickerProps) {
    // Convert ISO string to Date object
    const selectedDate = value ? new Date(value) : null

    const handleChange = (date: Date | null) => {
        if (date) {
            onChange(date.toISOString())
        } else {
            onChange('')
        }
    }

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation()
        onChange('')
    }

    return (
        <div className="relative">
            <DatePicker
                selected={selectedDate}
                onChange={handleChange}
                placeholderText={placeholder}
                minDate={minDate}
                maxDate={maxDate}
                showTimeSelect
                timeFormat="HH:mm"
                injectTimes={[
                    new Date(new Date().setHours(0, 0, 0, 0)),
                    new Date(new Date().setHours(23, 59, 0, 0)),
                ]}
                timeIntervals={15}
                timeCaption="Time"
                dateFormat="yyyy-MM-dd HH:mm"
                showPopperArrow={false}
                portalId="datepicker-portal"
                className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 pr-16 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="p-1 rounded hover:bg-gray-700 text-gray-500 hover:text-gray-300 transition-colors"
                        title="Clear"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
                <Calendar className="h-4 w-4 text-gray-500 pointer-events-none" />
            </div>
        </div>
    )
}
