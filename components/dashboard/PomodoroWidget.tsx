'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'

interface PomodoroWidgetProps {
  isEnabled: boolean
  workSeconds: number
  restSeconds: number
  frequency: number
  currentSessionStart?: string
  cyclesCompleted?: number
  onStart?: () => void
  onStop?: () => void
  onPause?: () => void
}

export function PomodoroWidget({
  isEnabled,
  workSeconds,
  restSeconds,
  frequency,
  currentSessionStart,
  cyclesCompleted = 0,
  onStart,
  onStop,
  onPause,
}: PomodoroWidgetProps) {
  const [isRunning, setIsRunning] = useState(!!currentSessionStart)
  const [elapsed, setElapsed] = useState(0)

  if (!isEnabled) {
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 rounded-full bg-gray-800 flex items-center justify-center mb-4">
            <svg className="h-8 w-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-400 text-sm">Pomodoro is disabled</p>
          <p className="text-gray-500 text-xs mt-1">Enable it in Settings to track focus sessions</p>
        </div>
      </div>
    )
  }

  const workMinutes = Math.floor(workSeconds / 60)
  const restMinutes = Math.floor(restSeconds / 60)
  const isWorkPhase = true
  const currentSeconds = isWorkPhase ? workSeconds : restSeconds
  const progress = Math.min((elapsed / currentSeconds) * 100, 100)

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleStart = () => {
    setIsRunning(true)
    setElapsed(0)
    onStart?.()
  }

  const handleStop = () => {
    setIsRunning(false)
    setElapsed(0)
    onStop?.()
  }

  const circumference = 2 * Math.PI * 45

  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-200">Pomodoro</h3>
        <span className="text-xs text-gray-500">{cyclesCompleted}/{frequency} cycles</span>
      </div>

      <div className="flex items-center justify-center">
        <div className="relative h-28 w-28">
          <svg className="h-full w-full -rotate-90">
            <circle
              cx="56"
              cy="56"
              r="45"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-gray-800"
            />
            <circle
              cx="56"
              cy="56"
              r="45"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (progress / 100) * circumference}
              strokeLinecap="round"
              className={isWorkPhase ? 'text-blue-500' : 'text-green-500 transition-colors'}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-gray-100">
              {formatTime(isRunning ? currentSeconds - elapsed : currentSeconds)}
            </span>
            <span className="text-xs text-gray-500">
              {isWorkPhase ? 'Work' : 'Rest'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-4">
        {!isRunning ? (
          <Button onClick={handleStart} size="sm">
            Start
          </Button>
        ) : (
          <>
            <Button onClick={handleStop} variant="danger" size="sm">
              Stop
            </Button>
          </>
        )}
      </div>

      <div className="mt-4 flex justify-center gap-4 text-xs text-gray-500">
        <span>{workMinutes}m work</span>
        <span>•</span>
        <span>{restMinutes}m rest</span>
      </div>
    </div>
  )
}
