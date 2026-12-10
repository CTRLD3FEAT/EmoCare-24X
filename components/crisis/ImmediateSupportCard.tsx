'use client'

import Link from 'next/link'
import { Phone, ShieldCheck, HeartHandshake } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CallReassuranceAccordion from '@/components/crisis/CallReassuranceAccordion'
import { RiskTier } from '@/types'
import { cn } from '@/lib/utils'

interface ImmediateSupportCardProps {
  riskTier: RiskTier
  emergencyRequired?: boolean
  suggestedActions?: string[]
  onActionSelect?: (action: string) => void
  onOpenCalmNow?: () => void
  compact?: boolean
}

export default function ImmediateSupportCard({
  riskTier,
  emergencyRequired,
  suggestedActions = [],
  onActionSelect,
  onOpenCalmNow,
  compact = false,
}: ImmediateSupportCardProps) {
  const { t } = useLanguage()
  const showEscalation = riskTier === 'high' || riskTier === 'critical' || Boolean(emergencyRequired)

  if (!showEscalation && suggestedActions.length === 0) {
    return null
  }

  return (
    <section
      aria-label={t.immediate_support_title}
      className={cn(
        'rounded-2xl border p-4 space-y-3 transition-colors',
        showEscalation
          ? 'bg-risk-critical/10 border-risk-critical/40 text-ink'
          : 'bg-mist/60 border-border text-ink'
      )}
    >
      {showEscalation && (
        <div className="space-y-2.5">
          <div className="flex items-start gap-2.5">
            <HeartHandshake size={20} className="text-risk-critical shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-ink">{t.immediate_support_title}</h2>
              {!compact && (
                <p className="text-xs text-muted mt-1 leading-relaxed">{t.immediate_support_body}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href="tel:1191"
              className="flex items-center justify-center gap-2 rounded-xl bg-teal hover:bg-deep-teal text-teal-foreground px-3.5 py-2.5 text-xs font-semibold transition-colors"
            >
              <Phone size={14} aria-hidden="true" />
              <span>{t.call_samaritans}</span>
            </a>
            <a
              href="tel:2477"
              className="flex items-center justify-center gap-2 rounded-xl bg-surface hover:bg-mist border border-border text-ink px-3.5 py-2.5 text-xs font-semibold transition-colors"
            >
              <Phone size={14} aria-hidden="true" />
              <span>{t.call_sama_sevana}</span>
            </a>
            <a
              href="tel:1990"
              className="flex items-center justify-center gap-2 rounded-xl bg-surface hover:bg-mist border border-border text-ink px-3.5 py-2 text-xs font-medium transition-colors"
            >
              <Phone size={13} aria-hidden="true" />
              <span>{t.call_ambulance}</span>
            </a>
            <a
              href="tel:119"
              className="flex items-center justify-center gap-2 rounded-xl bg-surface hover:bg-mist border border-border text-ink px-3.5 py-2 text-xs font-medium transition-colors"
            >
              <Phone size={13} aria-hidden="true" />
              <span>{t.call_police}</span>
            </a>
          </div>

          <CallReassuranceAccordion />

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Link
              href="/safety"
              className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-border hover:border-teal px-3 py-1.5 text-xs font-medium text-deep-teal transition-colors"
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{t.open_safety_plan}</span>
            </Link>
            {onOpenCalmNow && (
              <button
                type="button"
                onClick={onOpenCalmNow}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-border hover:border-teal px-3 py-1.5 text-xs font-medium text-ink transition-colors"
              >
                <span>{t.calm_now}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {suggestedActions.length > 0 && (
        <div className={cn(showEscalation && 'pt-2 border-t border-border/70')}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted mb-1.5">
            {t.suggested_next}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestedActions.map((action, idx) => (
              <button
                key={`${action}-${idx}`}
                type="button"
                onClick={() => onActionSelect?.(action)}
                className="rounded-full bg-surface border border-border hover:border-teal hover:bg-mist/70 px-3 py-1.5 text-xs text-ink transition-colors text-left"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
