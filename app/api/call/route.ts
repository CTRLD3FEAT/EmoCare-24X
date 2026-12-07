import { NextRequest, NextResponse } from 'next/server'
import { analyzeCrisisText, generateResponse, getFallbackResponse } from '@/lib/gemini'
import { auditAndRefineResponse } from '@/lib/nlp/critic'
import { formatRAGContextForLLM, retrieveContext } from '@/lib/rag/client'
import { escapeHtml } from '@/lib/utils'
import { ChatHistoryTurn, Language, VoiceProsodyCue } from '@/types'

function sanitizeHistory(rawHistory: unknown): ChatHistoryTurn[] {
  if (!Array.isArray(rawHistory)) return []
  return rawHistory
    .filter(
      (item): item is { role: string; content: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as any).content === 'string' &&
        ((item as any).role === 'user' || (item as any).role === 'assistant')
    )
    .slice(-8)
    .map((item) => ({
      role: item.role as 'user' | 'assistant',
      content: item.content.trim().slice(0, 1000),
    }))
    .filter((item) => item.content.length > 0)
}

function formatProsodyGuidance(cue?: VoiceProsodyCue): string | null {
  switch (cue) {
    case 'rapid_agitated':
      return 'Voice Affect Cue: Caller is speaking rapidly or sounding activated. Open with one short, grounding sentence and speak calmly and slowly.'
    case 'slow_fatigued':
      return 'Voice Affect Cue: Caller is speaking slowly or sounding exhausted. Keep your response gentle, brief, and low-effort to process.'
    case 'hesitant_paused':
      return 'Voice Affect Cue: Caller paused or hesitated before speaking. Reassure them there is zero rush and validate their courage in speaking.'
    case 'steady':
      return 'Voice Affect Cue: Caller pacing appears steady.'
    default:
      return null
  }
}

export async function POST(request: NextRequest) {
  let language: Language = 'en'
  try {
    const body = await request.json()
    const { message, lang = 'en', sessionId, history = [], prosodyCue } = body

    language = lang === 'si' || lang === 'ta' || lang === 'en' ? lang : 'en'
    const callerText =
      typeof message === 'string' && message.trim()
        ? message.trim()
        : 'Hello, I am calling for support.'

    const boundedHistory = sanitizeHistory(history)
    const validCue: VoiceProsodyCue | undefined =
      prosodyCue === 'rapid_agitated' ||
      prosodyCue === 'slow_fatigued' ||
      prosodyCue === 'hesitant_paused' ||
      prosodyCue === 'steady'
        ? prosodyCue
        : undefined

    const analysis = await analyzeCrisisText({
      message: callerText,
      language,
      conversationHistory: boundedHistory,
    })

    const ragContext = await retrieveContext(callerText, language, analysis.riskTier)
    const prosodyGuidance = formatProsodyGuidance(validCue)
    const contextString = [
      'Voice call context: Caller is speaking live on a 24X voice call in Sri Lanka. Keep the reply warm, natural to hear aloud, and concise.',
      prosodyGuidance,
      formatRAGContextForLLM(ragContext, analysis),
    ]
      .filter(Boolean)
      .join('\n\n')

    const draftResponse = await generateResponse(
      callerText,
      language,
      contextString,
      boundedHistory
    )

    // Post-generation Anti-Sycophancy & Safety Critic
    const criticResult = auditAndRefineResponse({
      userMessage: callerText,
      draftResponse,
      language,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory,
    })

    return NextResponse.json({
      sessionId: sessionId || `call-${Date.now()}`,
      language,
      response: criticResult.refinedResponse,
      analysis,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory || 'stable',
      emergencyRequired: analysis.emergencyRequired,
      suggestedActions: analysis.recommendations.slice(0, 3),
      twiml: generateTwiML(criticResult.refinedResponse, language),
    })
  } catch (error) {
    console.error('Call API error:', error)
    return NextResponse.json(
      {
        error: 'Failed to process voice request',
        response: getFallbackResponse(language),
      },
      { status: 500 }
    )
  }
}

function generateTwiML(text: string, lang: Language): string {
  const safeText = escapeHtml(text)
  const langCode = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-IN' : 'en-US'

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="${langCode}">${safeText}</Say>
  <Pause length="1"/>
  <Gather input="speech dtmf" numDigits="1" timeout="6" action="/api/call/input?lang=${lang}" method="POST">
    <Say language="${langCode}">You can keep speaking, or press 1 for immediate hotline numbers.</Say>
  </Gather>
</Response>`
}
