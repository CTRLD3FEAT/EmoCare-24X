'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, AlertCircle, Phone, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import i18n from '@/data/i18n/strings'
import { RiskTier } from '@/types'
import Link from 'next/link'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export default function ChatInterface() {
  const { language } = useLanguage()
  const t = i18n[language] as typeof i18n.en
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [riskTier, setRiskTier] = useState<RiskTier>('low')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!input.trim() || loading) return

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input, lang: language }),
      })

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
      }
      setMessages(prev => [...prev, assistantMessage])

      if (data.analysis?.riskTier) {
        setRiskTier(data.analysis.riskTier)
      }
    } catch (error) {
      console.error('Failed to send:', error)
    } finally {
      setLoading(false)
    }
  }

  const riskColors: Record<RiskTier, string> = {
    low: 'bg-[hsl(var(--risk-low))]',
    moderate: 'bg-[hsl(var(--risk-moderate))]',
    high: 'bg-[hsl(var(--risk-high))]',
    critical: 'bg-[hsl(var(--risk-critical))]',
  }

  return (
    <div className="flex flex-col h-screen max-w-lg mx-auto bg-sand">
      {/* Header */}
      <header className={cn(
        'px-4 py-3 text-white font-semibold flex items-center gap-2 sticky top-0 z-10',
        riskColors[riskTier]
      )}>
        <Link href="/" className="hover:opacity-80 transition-opacity text-white text-lg leading-none">←</Link>
        <span className="flex-1 text-center pr-6">{t.speaking_to}</span>
        <span className="text-xs opacity-90 bg-white/20 px-2 py-0.5 rounded-full">{riskTier.toUpperCase()}</span>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-16">
            <Heart size={56} className="mx-auto mb-4 text-teal opacity-60" />
            <p className="text-lg font-medium text-ink mb-2">{t.chat_welcome}</p>
            <p className="text-sm text-muted">💙 You are not alone.</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed',
              msg.role === 'user'
                ? 'ml-auto bg-teal text-white rounded-br-sm'
                : 'mr-auto bg-white border border-border text-ink rounded-bl-sm'
            )}
          >
            {msg.content}
          </div>
        ))}

        {loading && (
          <div className="mr-auto bg-white border border-border p-3 rounded-2xl rounded-bl-sm max-w-[80%]">
            <span className="animate-pulse text-muted text-sm">...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="border-t border-border p-3 flex gap-2 bg-white">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.chat_placeholder}
          className="flex-1 px-4 py-2.5 border border-border rounded-full text-sm bg-sand focus:outline-none focus:ring-2 focus:ring-teal/50 text-ink"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={cn(
            'px-4 py-2.5 rounded-full text-white font-medium transition-all text-sm flex items-center gap-1',
            loading || !input.trim() ? 'bg-muted cursor-not-allowed' : 'bg-teal hover:bg-deep-teal'
          )}
        >
          <Send size={16} />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {/* Emergency Banner */}
      <div className="border-t border-border p-3 bg-risk-critical/10 text-center">
        <p className="text-xs text-risk-critical flex items-center justify-center gap-1">
          <AlertCircle size={12} />
          In emergency? Call <strong>1191</strong> or visit nearest hospital
        </p>
      </div>
    </div>
  )
}
