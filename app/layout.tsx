import type { Metadata } from 'next'
import './globals.css'
import { Providers } from '@/components/providers/Providers'

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'Tracksy'

export const metadata: Metadata = {
  title: APP_NAME,
  description: 'Track your time and productivity',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased" suppressHydrationWarning>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
