import type { Metadata, Viewport } from 'next'
import { Noto_Sans, Noto_Sans_Sinhala, Noto_Sans_Tamil } from 'next/font/google'
import './globals.css'
import { LanguageProvider } from '@/components/crisis/LanguageProvider'

const notoSans = Noto_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans',
  display: 'swap',
})

const notoSinhala = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sinhala',
  display: 'swap',
})

const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-tamil',
  display: 'swap',
})

export const metadata: Metadata = {
  title: '24X — 24/7 Crisis & Mental Health Support | Sri Lanka',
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
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="antialiased bg-sand text-ink font-sans">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  )
}
