'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface DomainInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  onAdd?: () => void
  disabled?: boolean
}

export function DomainInput({ value, onChange, placeholder = 'example.com', onAdd, disabled }: DomainInputProps) {
  const [error, setError] = useState('')

  const validateDomain = (domain: string): boolean => {
    if (!domain) {
      setError('Domain is required')
      return false
    }
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
    if (!domainRegex.test(domain)) {
      setError('Invalid domain format')
      return false
    }
    setError('')
    return true
  }

  const handleChange = (newValue: string) => {
    onChange(newValue.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0])
    setError('')
  }

  const handleAdd = () => {
    if (validateDomain(value) && onAdd) {
      onAdd()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && onAdd) {
      handleAdd()
    }
  }

  return (
    <div className="flex gap-2">
      <div className="flex-1">
        <Input
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          error={error}
          disabled={disabled}
        />
      </div>
      {onAdd && (
        <Button onClick={handleAdd} disabled={disabled || !value}>
          Add
        </Button>
      )}
    </div>
  )
}
