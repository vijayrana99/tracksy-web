import type { Metadata } from 'next'
import { config } from '@/lib/config'
import './globals.css'

export const metadata: Metadata = {
  title: config.app.name,
  description: 'Track your time and productivity',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        {children}
      </body>
    </html>
  )
}
