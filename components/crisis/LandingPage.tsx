'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  AlertCircle,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import QuickExitButton from '@/components/crisis/QuickExitButton'
import { Language } from '@/types'

export default function LandingPage() {
  const router = useRouter()
  const { language, setLanguage, t } = useLanguage()

  // 24X is a temporary bridge — when phone lines are busy or unreachable,
  // it offers immediate support until a human professional can connect.
  const bridgeNote =
    '24X is a temporary bridge when phone lines are busy or down; if you are in immediate danger, please call 1191 (Samaritans) or 1990 (Suwa Seriya) directly.'

  const channels = [
    {
      id: 'chat' as const,
      icon: MessageCircle,
      label: t.red_home_card1_title,
      shortDesc: t.red_home_card1_desc,
      color: 'bg-teal/20 text-teal',
      hoverColor: 'hover:bg-teal/30',
      iconBg: 'bg-teal/10',
    },
    {
      id: 'voice' as const,
      icon: Phone,
      label: t.red_home_card2_title,
      shortDesc: t.red_home_card2_desc,
      color: 'bg-deep-teal/20 text-deep-teal',
      hoverColor: 'hover:bg-deep-teal/30',
      iconBg: 'bg-deep-teal/10',
    },
    {
      id: 'safety' as const,
      icon: ShieldCheck,
      label: t.red_home_card3_title,
      shortDesc: t.red_home_card3_desc,
      color: 'bg-amber/20 text-amber-400',
      hoverColor: 'hover:bg-amber/30',
      iconBg: 'bg-amber/10',
    },
  ]

  const handleChannelSelect = (channel: 'chat' | 'voice' | 'safety') => {
    router.push(`/${channel}`)
  }

  return (
    <div className="min-h-screen bg-sand text-ink flex flex-col">
      {/* Top pill bar: Language picker / theme / Quick exit */}
      <header className="w-full max-w-3xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <CrisisToolbar showLanguageToggle={true} compact className="" />
        </div>
        <QuickExitButton compact={false} />
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 md:py-10">
        {/* Brand */}
        <div className="text-center mb-8 max-w-md w-full">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-ink mb-3 [text-wrap:balance] tracking-tight">
            24<span className="text-teal">X</span>
          </h1>
          <p className="text-lg font-semibold text-ink mb-2">{t.red_home_greeting}</p>
          <p className="text-base text-ink/80 leading-relaxed max-w-lg mx-auto">
            {t.red_home_sub}
          </p>
        </div>

        {/* Channel cards — 3 across */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-md mb-8"
          role="list"
          aria-label={t.choose_channel}
        >
          {channels.map((channel) => {
            const Icon = channel.icon
            return (
              <Link
                key={channel.id}
                href={`/${channel.id}`}
                role="listitem"
                onClick={() => handleChannelSelect(channel.id)}
                className={cn(
                  'flex flex-col items-center gap-3 p-5 sm:p-6 rounded-2xl border bg-surface text-left transition-[border-color,background-color] duration-150 ease-out',
                  'hover:border-teal/40 hover:bg-surface/70 active:scale-[0.98]',
                )}
              >
                <div className={cn('p-3 rounded-xl shrink-0', channel.iconBg)}>
                  <Icon size={24} aria-hidden="true" className={channel.color.split(' ')[1] === 'text-teal' ? 'text-teal' : 'text-deep-teal'} />
                </div>
                <p className="font-semibold text-ink text-center truncate">
                  {channel.label}
                </p>
                <p className="text-xs text-muted text-center leading-relaxed">
                  {channel.shortDesc}
                </p>
              </Link>
            )
          })}
        </div>

        {/* Safety plan text link */}
        <div className="w-full max-w-md mb-8 text-center">
          <Link
            href="/safety"
            className="inline-flex items-center gap-1 rounded-full border border-teal/40 bg-teal/10 px-4 py-2 text-xs font-medium text-teal hover:bg-teal/20 transition-colors"
          >
            <ShieldCheck size={14} className="text-teal" aria-hidden="true" />
            {t.red_home_safety_link}
          </Link>
        </div>

        {/* Human help panel */}
        <div
          className="w-full max-w-md rounded-2xl bg-surface border border-border p-4 text-center space-y-3"
        >
          <div className="flex items-center justify-center gap-2 text-xs text-muted">
            <AlertCircle size={12} className="text-risk-critical shrink-0" aria-hidden="true" />
            <span>{t.disclaimer}</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-center gap-2 p-2 rounded-xl bg-mist/50 border border-border/50">
              <Phone size={12} className="text-teal shrink-0" aria-hidden="true" />
              <span className="font-medium text-ink">1191 — Samaritans Sri Lanka</span>
              <span className="text-muted">(24/7)</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2 rounded-xl bg-mist/50 border border-border/50">
              <Phone size={12} className="text-deep-teal shrink-0" aria-hidden="true" />
              <span className="font-medium text-ink">1990 — Suwa Seriya</span>
              <span className="text-muted">(24/7 ambulance &amp; crisis)</span>
            </div>
            <div className="flex items-center justify-center gap-2 p-2 rounded-xl bg-mist/50 border border-border/50">
              <Phone size={12} className="text-amber-400 shrink-0" aria-hidden="true" />
              <span className="font-medium text-ink">011-2696666 — CCC Line</span>
              <span className="text-muted">(8am–10pm daily)</span>
            </div>
          </div>

          <div className="pt-2 border-t border-border/50">
            <p className="text-[11px] text-muted leading-relaxed">
              {t.human_help_note || 'These are verified Sri Lankan crisis lines. 24X is an AI bridge — not a substitute for human care.'}
            </p>
          </div>
        </div>
      </div>

      {/* Brown bottom bar per PDF design */}
      <footer
        className="border-t border-border px-3 py-2.5 text-center fixed bottom-0 left-0 right-0 z-40"
        style={{ backgroundColor: '#8D7B5C' }}
      >
        <p className="text-xs text-white flex flex-wrap items-center justify-center gap-2">
          <span className="font-medium">{t.red_home_human_bar}</span>
        </p>
      </footer>
    </div>
  )
}
