'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun, Wind } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CalmNowModal, { CalmTab } from '@/components/crisis/CalmNowModal'
import QuickExitButton from '@/components/crisis/QuickExitButton'
import { Language } from '@/types'
import { cn } from '@/lib/utils'

interface CrisisToolbarProps {
  showLanguageToggle?: boolean
  compact?: boolean
  className?: string
  externalCalmOpen?: boolean
  onExternalCalmOpenChange?: (open: boolean) => void
  calmInitialTab?: CalmTab
}

const LANG_OPTIONS: Array<{ code: Language; short: string; label: string }> = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'si', short: 'සිං', label: 'සිංහල' },
  { code: 'ta', short: 'த', label: 'தமிழ்' },
]

export default function CrisisToolbar({
  showLanguageToggle = true,
  compact = false,
  className,
  externalCalmOpen,
  onExternalCalmOpenChange,
  calmInitialTab = 'breathing',
}: CrisisToolbarProps) {
  const { language, setLanguage, t, theme, toggleTheme } = useLanguage()
  const [internalCalmOpen, setInternalCalmOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const calmOpen = externalCalmOpen !== undefined ? externalCalmOpen : internalCalmOpen
  const setCalmOpen = onExternalCalmOpenChange || setInternalCalmOpen

  const isDark =
    mounted &&
    (theme === 'dark' ||
      (theme === 'system' && document.documentElement.classList.contains('dark')))

  return (
    <>
      <div className={cn('flex items-center gap-1.5 flex-wrap', className)}>
        {showLanguageToggle && (
          <div
            role="group"
            aria-label={t.select_language}
            className="inline-flex items-center rounded-full border border-border bg-surface p-0.5"
          >
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                aria-label={opt.label}
                aria-pressed={language === opt.code}
                className={cn(
                  'px-2 py-1 rounded-full text-[11px] font-medium transition-colors',
                  language === opt.code
                    ? 'bg-teal text-teal-foreground'
                    : 'text-muted hover:text-ink'
                )}
              >
                {compact ? opt.short : opt.label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setCalmOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-teal/40 bg-mist px-3 py-1.5 text-xs font-semibold text-deep-teal hover:bg-teal hover:text-teal-foreground transition-colors"
        >
          <Wind size={14} aria-hidden="true" />
          <span>{t.calm_now}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t.theme_toggle}
          className="inline-flex items-center justify-center rounded-full border border-border bg-surface p-1.5 text-ink hover:bg-mist transition-colors"
        >
          {isDark ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
        </button>

        <QuickExitButton compact={compact} />
      </div>

      <CalmNowModal
        open={calmOpen}
        onClose={() => setCalmOpen(false)}
        initialTab={calmInitialTab}
      />
    </>
  )
}
