'use client'

import { useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import { cn } from '@/lib/utils'

interface CallReassuranceAccordionProps {
  className?: string
}

export default function CallReassuranceAccordion({ className }: CallReassuranceAccordionProps) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)

  return (
    <div className={cn('rounded-xl border border-border bg-surface/90 overflow-hidden', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-deep-teal hover:bg-mist/50 transition-colors"
      >
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>{t.what_happens_title}</span>
        </span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={cn('transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open && (
        <ul className="px-3.5 pb-3 pt-1 space-y-1.5 text-xs text-muted border-t border-border/70">
          <li>• {t.what_happens_free}</li>
          <li>• {t.what_happens_control}</li>
          <li>• {t.what_happens_listen}</li>
        </ul>
      )}
    </div>
  )
}
