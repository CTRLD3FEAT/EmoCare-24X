'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Phone, MessageCircle, ShieldCheck, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import { Language } from '@/types'

export default function LandingPage() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()
  const [selectedChannel, setSelectedChannel] = useState<'chat' | 'voice' | 'safety' | null>(null)

  const channels = [
    {
      id: 'chat' as const,
      icon: MessageCircle,
      label: t.channel_chat,
      shortDesc: t.channel_chat_desc,
      color: 'bg-teal text-teal-foreground',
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
    {
      id: 'safety' as const,
      icon: ShieldCheck,
      label: t.channel_safety,
      shortDesc: t.channel_safety_desc,
      color: 'bg-sand text-deep-teal border border-border',
      href: '/safety',
    },
  ]

  // 24X is a temporary bridge — when phone lines are busy or unreachable,
  // it offers immediate support until a human professional can connect.
  const bridgeNote = '24X is a temporary bridge when phone lines are busy or down; if you are in immediate danger, please call 1191 (Samaritans) or 1990 (Suwa Seriya) directly.'

  const handleChannelSelect = (channel: 'chat' | 'voice' | 'safety') => {
    setSelectedChannel(channel)
    router.push(`/${channel}`)
  }

  return (
    <div className="min-h-screen bg-sand text-ink flex flex-col">
      <p className="text-xs text-muted text-center mt-2">{bridgeNote}</p>
      {/* Top utility bar */}
      <header className="w-full max-w-3xl mx-auto px-4 pt-4 flex items-center justify-end">
        <CrisisToolbar showLanguageToggle={false} />
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {/* Brand & Calm Introduction */}
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-8 max-w-md"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-deep-teal mb-2 [text-wrap:balance]">
            24<span className="text-teal">X</span>
          </h1>
          <p className="text-base sm:text-lg text-ink font-medium">{t.hero_title}</p>
          <p className="text-sm text-muted mt-1 leading-relaxed">{t.tagline}</p>
        </motion.div>

        {/* Language Selector */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.12 }}
          className="mb-8 text-center"
        >
          <p className="text-xs font-medium text-muted mb-2.5">{t.select_language}:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'si', label: 'සිංහල' },
                { code: 'ta', label: 'தமிழ்' },
              ] as Array<{ code: Language; label: string }>
            ).map(({ code, label }) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                aria-pressed={language === code}
                className={cn(
                  'px-5 py-2 rounded-full text-sm font-medium transition-colors',
                  language === code
                    ? 'bg-teal text-teal-foreground shadow-sm'
                    : 'bg-surface border border-border hover:border-teal/50 text-ink'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Channel Selection */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full max-w-md"
        >
          <h2 className="text-lg font-semibold text-center mb-4 text-ink [text-wrap:balance]">{t.choose_channel}</h2>
          <div className="space-y-3">
            {channels.map((channel) => {
              const Icon = channel.icon
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => handleChannelSelect(channel.id)}
                  className={cn(
                    'w-full flex items-center gap-4 p-4 sm:p-5 rounded-2xl border-2 bg-surface text-left ' +
                      'transition-[border-color,box-shadow,background-color,transform] duration-150 ease-out ' +
                      'hover:shadow-sm active:scale-[0.97]',
                    selectedChannel === channel.id
                      ? 'border-teal bg-mist'
                      : 'border-border hover:border-teal/50'
                  )}
                >
                  <div className={cn('p-3 rounded-xl shrink-0', channel.color)}>
                    <Icon size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-semibold text-ink">{channel.label}</p>
                    <p className="text-xs sm:text-sm text-muted mt-0.5">{channel.shortDesc}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </motion.div>

        {/* Crisis Support Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 w-full max-w-md rounded-2xl bg-surface border border-border p-4 text-center space-y-2.5"
        >
          <p className="text-xs text-muted flex items-center justify-center gap-1.5 leading-relaxed">
            <AlertCircle size={14} className="text-risk-critical shrink-0" aria-hidden="true" />
            <span>{t.disclaimer}</span>
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <a
              href="tel:1191"
              className="inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-4 py-2.5 text-xs font-semibold transition-colors"
            >
              <Phone size={12} aria-hidden="true" />
              <span>{t.call_samaritans}</span>
            </a>
            <a
              href="tel:2477"
              className="inline-flex items-center gap-1.5 rounded-full bg-mist hover:bg-teal hover:text-teal-foreground text-deep-teal px-4 py-2.5 text-xs font-semibold transition-colors"
            >
              <Phone size={12} aria-hidden="true" />
              <span>{t.call_sama_sevana}</span>
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
