import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { LanguageProvider } from '@/components/crisis/LanguageProvider'

const notoSans = localFont({
  src: './fonts/noto-sans-latin.woff2',
  weight: '400 700',
  variable: '--font-noto-sans',
  display: 'swap',
  adjustFontFallback: false,
})

const notoSinhala = localFont({
  src: './fonts/noto-sans-sinhala.woff2',
  weight: '400 700',
  variable: '--font-noto-sinhala',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

const notoTamil = localFont({
  src: './fonts/noto-sans-tamil.woff2',
  weight: '400 700',
  variable: '--font-noto-tamil',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  title: 'EmoCare 24X — 24/7 Crisis & Mental Health Support | Sri Lanka',
  description:
    'Get immediate, confidential mental health support in Sinhala, Tamil, or English. ' +
    'You are not alone. Help is available right now.',
  keywords: [
    'Sri Lanka suicide prevention',
    'mental health help',
    'Sinhala crisis hotline',
    'Tamil counselling',
    'EmoCare 24X',
    'Samaritans Sri Lanka',
    'NIMH Sri Lanka',
  ],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${notoSans.variable} ${notoSinhala.variable} ${notoTamil.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="antialiased bg-sand text-ink font-sans">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}
