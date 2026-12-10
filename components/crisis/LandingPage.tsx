'use client'

import { MessageCircle, Headphones, ShieldCheck, Phone, AlertCircle, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import QuickExitButton from '@/components/crisis/QuickExitButton'
import { TranslationDictionary } from '@/data/i18n/strings'

interface Channel {
  href: string
  icon: React.ElementType
  labelKey: keyof TranslationDictionary
  descKey: keyof TranslationDictionary
}

const channels: Channel[] = [
  { href: '/chat', icon: MessageCircle, labelKey: 'channel_chat', descKey: 'channel_chat_desc' },
  { href: '/voice', icon: Headphones, labelKey: 'channel_voice', descKey: 'channel_voice_desc' },
  { href: '/safety', icon: ShieldCheck, labelKey: 'channel_safety', descKey: 'channel_safety_desc' },
]

export default function LandingPage() {
  const { t } = useLanguage()

  return (
    <div className="bg-surface text-ink min-h-screen relative">
      <header className="border-b border-border/60 bg-surface/50">
        <div className="max-w-3xl mx-auto px-4 py-2 flex items-center justify-between">
          <CrisisToolbar showLanguageToggle={true} compact={true} />
          <QuickExitButton />
        </div>
      </header>

      <main className="px-4 py-6 md:py-10 max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-ink mb-3 [text-wrap:balance] tracking-tight">
            <span className="text-ink">EmoCare</span>{' '}
            <span className="text-teal relative group cursor-default">24X
              <span className="absolute inset-0 blur-sm group-hover:blur-none transition-all duration-300 opacity-30 group-hover:opacity-50"></span>
            </span>
          </h1>
          <p className="text-lg font-semibold text-ink mb-2">{t.hero_title}</p>
          <p className="text-base text-ink/80 leading-relaxed max-w-lg mx-auto">
            {t.hero_subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-md mx-auto mb-8" role="list" aria-label={t.choose_channel}>
          {channels.map((channel, i) => {
            const Icon = channel.icon
            return (
              <a
                key={i}
                href={channel.href}
                role="listitem"
                className={cn(
                  'flex flex-col items-center gap-3 p-5 sm:p-6 rounded-2xl border bg-surface text-left transition-all duration-150 ease-out glow',
                  'hover:border-teal/40 hover:bg-surface/70',
                )}
              >
                <div className="p-3 rounded-xl shrink-0 bg-mist/50 border border-border">
                  <Icon size={24} className="text-teal" aria-hidden="true" />
                </div>
                <p className="font-semibold text-ink text-center break-words text-base">
                  {t[channel.labelKey] || channel.labelKey}
                </p>
                <p className="text-xs text-ink/70 text-center leading-relaxed break-words">
                  {t[channel.descKey] || channel.descKey}
                </p>
              </a>
            )
          })}
        </div>

        <div className="w-full max-w-md mx-auto mb-8 text-center">
          <a
            href="/safety"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border border-teal/40',
              'bg-teal/10 px-4 py-2 text-sm font-medium text-teal',
              'hover:bg-teal/20 transition-colors',
            )}
          >
            <ShieldCheck size={16} className="text-teal" aria-hidden="true" />
            {t.open_safety_plan}
          </a>
        </div>
      </main>

      {/* Warning moved to footer - green for safety */}
      <footer className="border-t border-border px-4 py-1.5 text-center text-xs text-ink/70">
        <div className="flex items-center justify-center gap-1.5">
          <AlertCircle size={12} className="text-teal shrink-0" aria-hidden="true" />
          <span className="font-medium">If you are in immediate danger, please call 1191, 2477, 119, or 1990 directly.</span>
        </div>
        <div className="flex items-center justify-center gap-1 mt-1">
          <Heart size={10} className="text-teal" aria-hidden="true" />
          <span>Developed with the love for humans by humans.</span>
        </div>
      </footer>
    </div>
  )
}