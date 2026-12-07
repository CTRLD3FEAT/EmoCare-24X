'use client'

import { LogOut } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import { cn } from '@/lib/utils'

interface QuickExitButtonProps {
  className?: string
  compact?: boolean
}

export default function QuickExitButton({ className, compact = false }: QuickExitButtonProps) {
  const { t } = useLanguage()

  const handleQuickExit = () => {
    // Replace current history entry so Back doesn't immediately expose the session
    window.location.replace('https://www.google.com')
  }

  return (
    <button
      type="button"
      onClick={handleQuickExit}
      aria-label={`${t.quick_exit} — ${t.quick_exit_hint}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-mist transition-colors',
        className
      )}
    >
      <LogOut size={14} aria-hidden="true" />
      <span className={compact ? 'hidden sm:inline' : ''}>{t.quick_exit}</span>
    </button>
  )
}
