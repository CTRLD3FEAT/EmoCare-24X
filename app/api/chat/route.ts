import { NextRequest, NextResponse } from 'next/server'
import { analyzeCrisisText, generateResponse, getFallbackResponse } from '@/lib/gemini'
import { auditAndRefineResponse } from '@/lib/nlp/critic'
import { formatRAGContextForLLM, retrieveContext } from '@/lib/rag/client'
import { ChatHistoryTurn, Language } from '@/types'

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
      content: item.content.trim().slice(0, 1200),
    }))
    .filter((item) => item.content.length > 0)
}

export async function POST(request: NextRequest) {
  let language: Language = 'en'
  try {
    const body = await request.json()
    const { message, lang = 'en', history = [] } = body

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { error: 'Invalid or missing message' },
        { status: 400 }
      )
    }

    language = lang === 'si' || lang === 'ta' || lang === 'en' ? lang : 'en'
    const boundedHistory = sanitizeHistory(history)

    // Stage 1 + Stage 2 dual-stage crisis analysis with multi-turn history & veiled cues
    const analysis = await analyzeCrisisText({
      message: message.trim(),
      language,
      conversationHistory: boundedHistory,
    })

    // Retrieve relevant Sri Lankan resources, coping strategies & cultural context
    const ragContext = await retrieveContext(message.trim(), language, analysis.riskTier)
    const contextString = formatRAGContextForLLM(ragContext, analysis)

    // Generate compassionate, culturally grounded response
    const draftResponse = await generateResponse(
      message.trim(),
      language,
      contextString,
      boundedHistory
    )

    // Stage 3: Post-generation Anti-Sycophancy & Safety Critic
    const criticResult = auditAndRefineResponse({
      userMessage: message.trim(),
      draftResponse,
      language,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory,
    })

    return NextResponse.json({
      response: criticResult.refinedResponse,
      analysis,
      retrievedContext: ragContext,
      suggestedActions: analysis.recommendations.slice(0, 3),
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory || 'stable',
      emergencyRequired: analysis.emergencyRequired,
      protectiveFactors: analysis.protectiveFactors || [],
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      {
        error: 'Failed to process message',
        response: getFallbackResponse(language, true),
        riskTier: 'high',
        emergencyRequired: true,
      },
      { status: 500 }
    )
  }
}
