'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, AlertCircle, Heart, Phone, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import { CalmTab } from '@/components/crisis/CalmNowModal'
import ImmediateSupportCard from '@/components/crisis/ImmediateSupportCard'
import { RiskTier } from '@/types'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export default function ChatInterface() {
  const router = useRouter()
  const { language, t } = useLanguage()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [riskTier, setRiskTier] = useState<RiskTier>('low')
  const [emergencyRequired, setEmergencyRequired] = useState(false)
  const [suggestedActions, setSuggestedActions] = useState<string[]>([])
  const [calmOpen, setCalmOpen] = useState(false)
  const [calmTab, setCalmTab] = useState<CalmTab>('breathing')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const isNearBottomRef = useRef(true)
  const forceScrollRef = useRef(false)

  const handleScroll = () => {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    // Only set near-bottom flag when user hasn't manually scrolled up
    const isNearBottom = distanceFromBottom <= 120
    if (isNearBottomRef.current && !isNearBottom) {
      // User scrolled up — don't auto-push them back down
      isNearBottomRef.current = isNearBottom
    } else if (!isNearBottomRef.current && isNearBottom) {
      // User scrolled back to bottom
      isNearBottomRef.current = isNearBottom
    }
  }

  useEffect(() => {
    if (forceScrollRef.current || isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      forceScrollRef.current = false
    }
  }, [messages, loading, emergencyRequired])

  const sendText = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || loading) return

    const userMessage: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: trimmed,
    }
    const boundedHistory = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }))

    forceScrollRef.current = true
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          lang: language,
          history: boundedHistory,
        }),
      })

      const data = await response.json()

      const assistantMessage: ChatMessage = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        content:
          typeof data.response === 'string' && data.response.trim()
            ? data.response
            : t.crisis_urgent,
      }
      setMessages((prev) => [...prev, assistantMessage])

      const nextTier: RiskTier =
        data.riskTier || data.analysis?.riskTier || 'low'
      setRiskTier(nextTier)

      const nextEmergency = Boolean(
        data.emergencyRequired ?? data.analysis?.emergencyRequired
      )
      setEmergencyRequired(nextEmergency)

      if (Array.isArray(data.suggestedActions)) {
        setSuggestedActions(data.suggestedActions)
      } else if (Array.isArray(data.analysis?.recommendations)) {
        setSuggestedActions(data.analysis.recommendations.slice(0, 3))
      }
    } catch (error) {
      console.error('Failed to send message:', error)
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: 'assistant',
          content: t.crisis_urgent,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendText(input)
  }

  const openCalmTab = (targetTab: CalmTab) => {
    setCalmTab(targetTab)
    setCalmOpen(true)
  }

  const handleSuggestedAction = (action: string) => {
    const lower = action.toLowerCase()
    if (
      lower.includes('tipp') ||
      lower.includes('cool-water') ||
      lower.includes('cool water') ||
      lower.includes('rapid reset') ||
      action.includes('සිසිල් ජල') ||
      action.includes('ක්ෂණික සන්සුන්') ||
      action.includes('குளிர் நீர்') ||
      action.includes('உடனடி அமைதி')
    ) {
      openCalmTab('tipp')
      return
    }
    if (
      lower.includes('5-4-3-2-1') ||
      lower.includes('ground') ||
      action.includes('5-4-3-2-1')
    ) {
      openCalmTab('grounding')
      return
    }
    if (
      lower.includes('breath') ||
      lower.includes('4-4-6') ||
      action.includes('හුස්ම') ||
      action.includes('சுவாச')
    ) {
      openCalmTab('breathing')
      return
    }
    if (
      lower.includes('safety plan') ||
      action.includes('ආරක්ෂක සැලැස්ම') ||
      action.includes('பாதுகாப்புத் திட்ட')
    ) {
      router.push('/safety')
      return
    }
    if (action.includes('1191')) {
      window.location.href = 'tel:1191'
      return
    }
    if (action.includes('2477')) {
      window.location.href = 'tel:2477'
      return
    }
    if (action.includes('1990')) {
      window.location.href = 'tel:1990'
      return
    }
    setInput(action)
  }

  const riskBadgeStyles: Record<RiskTier, string> = {
    low: 'bg-risk-low/20 text-deep-teal border-risk-low/40',
    moderate: 'bg-risk-moderate/20 text-ink border-risk-moderate/50',
    high: 'bg-risk-high/20 text-ink border-risk-high/50',
    critical: 'bg-risk-critical/20 text-risk-critical border-risk-critical/50',
  }

  const riskLabels: Record<RiskTier, string> = {
    low: t.risk_low,
    moderate: t.risk_moderate,
    high: t.risk_high,
    critical: t.risk_critical,
  }

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-sand border-x border-border/60">
      {/* Calm, clear Header — 24X as temporary bridge */}
      <header className="px-4 py-3 bg-surface border-b border-border sticky top-0 z-10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              aria-label={t.back_home}
              className="inline-flex items-center justify-center rounded-full p-1.5 text-ink hover:bg-mist transition-colors"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
            <div>
              <h1 className="text-sm sm:text-base font-semibold text-ink leading-tight">
                {t.speaking_to}
              </h1>
              <span
                className={cn(
                  'inline-block mt-0.5 text-[11px] font-medium px-2 py-0.5 rounded-full border',
                  riskBadgeStyles[riskTier]
                )}
              >
                {riskLabels[riskTier]}
              </span>
            </div>
          </div>

          {/* 24X bridge notice */}
          <div className="flex items-center gap-2 text-xs text-mist/80">
            <span className="bg-mist/20 px-2 py-0.5 rounded">
              24X — temporary bridge when phone lines are busy / down
            </span>
          </div>

          <CrisisToolbar
            compact
            showLanguageToggle
            externalCalmOpen={calmOpen}
            onExternalCalmOpenChange={setCalmOpen}
            calmInitialTab={calmTab}
          />
        </div>
      </header>

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 && (
          <div className="text-center py-12 px-4 max-w-md mx-auto space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-mist flex items-center justify-center">
              <Heart size={30} className="text-teal" aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-ink">{t.chat_welcome}</p>
            <p className="text-sm text-muted leading-relaxed">{t.chat_subwelcome}</p>
            <div className="pt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setCalmOpen(true)}
                className="rounded-full bg-mist hover:bg-teal hover:text-teal-foreground text-deep-teal px-4 py-2 text-xs font-semibold transition-colors"
              >
                {t.calm_now}
              </button>
              <Link
                href="/safety"
                className="rounded-full bg-surface border border-border hover:border-teal text-ink px-4 py-2 text-xs font-medium transition-colors"
              >
                {t.open_safety_plan}
              </Link>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap',
              msg.role === 'user'
                ? 'ml-auto bg-teal text-teal-foreground rounded-br-sm shadow-sm'
                : 'mr-auto bg-surface border border-border text-ink rounded-bl-sm shadow-sm'
            )}
          >
            {msg.content}
          </div>
        ))}

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mr-auto bg-surface border border-border px-4 py-3 rounded-2xl rounded-bl-sm max-w-[80%] flex items-center gap-2"
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" style={{ animationDelay: '300ms' }} />
            </span>
            <span className="text-muted text-xs font-medium">{t.status_thinking}</span>
          </div>
        )}

        {(riskTier === 'high' ||
          riskTier === 'critical' ||
          emergencyRequired ||
          suggestedActions.length > 0) && (
          <>
            <ImmediateSupportCard
              riskTier={riskTier}
              emergencyRequired={emergencyRequired}
              suggestedActions={suggestedActions}
              onActionSelect={handleSuggestedAction}
              onOpenCalmNow={() => openCalmTab('tipp')}
            />
            {suggestedActions.length > 0 && (
              <div
                className="mt-3 p-3 rounded-xl bg-mist/60 border border-teal/40 text-sm text-ink"
              >
                <p className="font-medium text-ink mb-1">
                  {suggestedActions.length} gentle next step{suggestedActions.length > 1 ? 's' : ''}
                </p>
                <ul className="space-y-1.5 text-xs">
                  {suggestedActions.map((action, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="flex-1">{i + 1}.</span>
                      <span dangerouslySetInnerHTML={{ __html: action }} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border p-3 flex gap-2 bg-surface"
      >
        <label htmlFor="chat-message-input" className="sr-only">
          {t.chat_placeholder}
        </label>
        <input
          id="chat-message-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chat_placeholder}
          className="flex-1 px-4 py-2.5 border border-border rounded-full text-sm bg-sand text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-teal/50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t.send}
          className={cn(
            'px-4 py-2.5 rounded-full font-medium transition-colors text-sm flex items-center gap-1.5',
            loading || !input.trim()
              ? 'bg-muted/40 text-muted cursor-not-allowed'
              : 'bg-teal hover:bg-deep-teal text-teal-foreground'
          )}
        >
          <Send size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{t.send}</span>
        </button>
      </form>

      {/* Emergency Footer */}
      <footer className="border-t border-border px-3 py-2.5 bg-risk-critical/10 text-center">
        <p className="text-xs text-ink flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 text-risk-critical font-medium">
            <AlertCircle size={13} aria-hidden="true" />
            {t.disclaimer}
          </span>
          <span className="text-[10px] text-mist/70 font-medium">
            24X is a temporary bridge when phone lines are busy or down.
          </span>
          <a
            href="tel:1191"
            className="inline-flex items-center gap-1 font-bold text-deep-teal underline underline-offset-2"
          >
            <Phone size={12} aria-hidden="true" />
            1191
          </a>
          <a
            href="tel:2477"
            className="inline-flex items-center gap-1 font-bold text-deep-teal underline underline-offset-2"
          >
            <Phone size={12} aria-hidden="true" />
            2477
          </a>
        </p>
      </footer>
    </div>
  )
}
