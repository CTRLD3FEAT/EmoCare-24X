import type { Metadata } from 'next'
import './globals.css'
import { LanguageProvider } from '@/components/crisis/LanguageProvider'

export const metadata: Metadata = {
  title: '24X — 24/7 Suicide Prevention | Sri Lanka',
  description:
    'Get immediate, confidential mental health support in Sinhala, Tamil, or English. ' +
    'You are not alone. Help is available right now.',
  keywords: [
    'Sri Lanka suicide prevention',
    'mental health help',
    'Sinhala crisis hotline',
    'Tamil counselling',
    '24X',
    'Samaritans Sri Lanka',
    'NIMH Sri Lanka',
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="antialiased bg-sand text-ink">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}
