'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, AlertCircle, Phone, ArrowLeft } from 'lucide-react'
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
      action.includes('குளிர் நீர்')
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

  const quickReplies = [
    t.red_quick_reply_1,
    t.red_quick_reply_2,
    t.red_quick_reply_3,
  ]

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-sand border-x border-border/60">
      {/* Top pill bar: Back / 24X badge / Quick exit */}
      <header className="px-4 py-3 bg-surface border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            aria-label={t.red_back}
            className="inline-flex items-center justify-center rounded-full p-1.5 text-ink hover:bg-mist/20 transition-colors"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full border border-teal/50 bg-mist/30 text-teal text-xs font-semibold">
              24X
            </span>
            <h1 className="text-sm sm:text-base font-semibold text-ink leading-tight">
              {t.speaking_to}
            </h1>
            <span
              className={cn(
                'inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border',
                riskBadgeStyles[riskTier]
              )}
            >
              {riskLabels[riskTier]}
            </span>
          </div>
        </div>
        <CrisisToolbar
          compact
          showLanguageToggle
          externalCalmOpen={calmOpen}
          onExternalCalmOpenChange={setCalmOpen}
          calmInitialTab={calmTab}
        />
      </header>

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.length === 0 && (
          <div className="text-center py-12 px-4 max-w-md mx-auto space-y-4">
            <div className="space-y-1">
              <p className="text-lg font-semibold text-ink">{t.red_chat_assistant1}</p>
              <p className="text-sm text-muted leading-relaxed">
                {t.red_home_sub}
              </p>
            </div>
            {/* User bubble (right, mint) */}
            <div className="ml-auto max-w-[80%] bg-teal text-teal-foreground px-4 py-2.5 rounded-2xl rounded-br-sm text-sm whitespace-pre-wrap self-end">
              {t.red_chat_user1}
            </div>
            {/* Quick-reply chips (one mint, two dark) */}
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => sendText(t.red_quick_reply_1)}
                className="rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-4 py-2 text-xs font-medium transition-colors"
              >
                {t.red_quick_reply_1}
              </button>
              <button
                type="button"
                onClick={() => sendText(t.red_quick_reply_2)}
                className="rounded-full border border-border bg-surface text-ink px-4 py-2 text-xs font-medium transition-colors"
              >
                {t.red_quick_reply_2}
              </button>
              <button
                type="button"
                onClick={() => sendText(t.red_quick_reply_3)}
                className="rounded-full border border-border bg-surface text-ink px-4 py-2 text-xs font-medium transition-colors"
              >
                {t.red_quick_reply_3}
              </button>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap',
              msg.role === 'user'
                ? 'ml-auto bg-teal text-teal-foreground rounded-br-sm'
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

      {/* Input composer: dark outlined input + mint mic, per PDF */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border p-3 flex gap-2 bg-surface/50"
      >
        <input
          id="chat-message-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.red_chat_composer_ph}
          className="flex-1 px-4 py-2.5 border border-border/30 rounded-full text-sm bg-sand/50 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
        <button
          type="button"
          aria-label={t.red_voice_end_call}
          className="p-2.5 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground flex items-center justify-center transition-colors"
        >
          <span aria-hidden="true">🎤</span>
        </button>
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

      {/* Brown bottom bar per PDF design */}
      <footer
        className="border-t border-border px-3 py-2.5 text-center"
        style={{ backgroundColor: '#8D7B5C' }}
      >
        <p className="text-xs text-white flex flex-wrap items-center justify-center gap-2">
          <span className="font-medium">{t.red_chat_bottom_bar}</span>
          <a
            href="tel:1191"
            className="inline-flex items-center gap-1 font-bold text-white underline underline-offset-2"
          >
            <Phone size={12} aria-hidden="true" />
            1191
          </a>
        </p>
      </footer>
    </div>
  )
}
