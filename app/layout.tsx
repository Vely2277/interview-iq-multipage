import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { InterviewProvider } from '@/contexts/interview-context'
import './globals.css'

export const metadata: Metadata = {
  title: 'InterviewIQ - AI-Powered Interview Coach',
  description: 'Master every interview with AI-powered practice sessions and feedback',
  generator: 'Next.js',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <style>{`
html {
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body>
        <InterviewProvider>
          {children}
        </InterviewProvider>
      </body>
    </html>
  )
}
