'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Phone, MessageCircle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from './LanguageProvider'
import i18n from '@/data/i18n/strings'

export default function LandingPage() {
  const router = useRouter()
  const { language, setLanguage } = useLanguage()
  const [selectedChannel, setSelectedChannel] = useState<'chat' | 'voice' | null>(null)

  const t = i18n[language]

  const channels = [
    {
      id: 'chat' as const,
      icon: MessageCircle,
      label: t.channel_chat,
      shortDesc: t.channel_chat_desc,
      color: 'bg-teal text-white',
      href: '/chat',
    },
    {
      id: 'voice' as const,
      icon: Phone,
      label: t.channel_voice,
      shortDesc: t.channel_voice_desc,
      color: 'bg-mist text-deep-teal',
      href: '/voice',
    },
  ]

  const handleChannelSelect = (channel: 'chat' | 'voice') => {
    setSelectedChannel(channel)
    setTimeout(() => {
      router.push(`/${channel}`)
    }, 300)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 py-12 bg-sand">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-8"
      >
        <h1 className="text-4xl md:text-5xl font-bold text-deep-teal mb-2">
          24<span className="text-teal">X</span>
        </h1>
        <p className="text-lg text-muted">{t.tagline}</p>
      </motion.div>

      {/* Language Selector */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mb-8"
      >
        <p className="text-sm text-muted mb-3">{t.select_language}:</p>
        <div className="flex gap-2">
          {[
            { code: 'en', label: 'English' },
            { code: 'si', label: 'සිංහල' },
            { code: 'ta', label: 'தமிழ்' },
          ].map(({ code, label }) => (
            <button
              key={code}
              onClick={() => setLanguage(code as 'en' | 'si' | 'ta')}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium transition-all',
                language === code
                  ? 'bg-teal text-white shadow-md'
                  : 'bg-white border border-border hover:border-teal/50 text-ink'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Channel Selection */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="w-full max-w-md"
      >
        <h2 className="text-xl font-semibold text-center mb-4 text-ink">{t.choose_channel}</h2>
        <div className="space-y-3">
          {channels.map((channel) => {
            const Icon = channel.icon
            return (
              <button
                key={channel.id}
                onClick={() => handleChannelSelect(channel.id)}
                className={cn(
                  'w-full flex items-center gap-4 p-5 rounded-xl border-2 transition-all hover:shadow-md bg-white',
                  selectedChannel === channel.id
                    ? 'border-teal bg-mist'
                    : 'border-border hover:border-teal/50'
                )}
              >
                <div className={cn('p-3 rounded-lg', channel.color)}>
                  <Icon size={24} />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-ink">{channel.label}</p>
                  <p className="text-sm text-muted">{channel.shortDesc}</p>
                </div>
              </button>
            )
          })}
        </div>
      </motion.div>

      {/* Crisis Warning */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-8 text-center"
      >
        <p className="text-xs text-muted flex items-center justify-center gap-1">
          <AlertCircle size={14} />
          {t.disclaimer}
        </p>
      </motion.div>
    </div>
  )
}
