import { NextRequest, NextResponse } from 'next/server'
import { analyzeCrisisText, generateResponse } from '@/lib/gemini'
import { retrieveContext } from '@/lib/rag/client'
import { Language } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, lang = 'en', history = [] } = body

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Invalid or missing message' },
        { status: 400 }
      )
    }

    const language: Language = ['en', 'si', 'ta'].includes(lang) ? lang : 'en'

    // Analyze crisis
    const analysis = await analyzeCrisisText({
      message,
      language,
      conversationHistory: history.map((h: any) => ({
        role: h.role,
        content: h.content,
      })),
    })

    // Retrieve relevant resources via RAG
    const ragContext = await retrieveContext(message, language, analysis.riskTier)
    
    // Generate contextual response using RAG results
    const contextString = ragContext.resources.length > 0
      ? ragContext.resources.map(r => `- ${r.content}`).join('\n')
      : null
    
    const response_text = await generateResponse(
      message, 
      language,
      contextString || undefined
    )

    return NextResponse.json({
      response: response_text,
      analysis,
      retrievedContext: ragContext,
      suggestedActions: analysis.recommendations.slice(0, 3),
      riskTier: analysis.riskTier,
      emergencyRequired: analysis.emergencyRequired,
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Failed to process message', response: 'We are here to listen.' },
      { status: 500 }
    )
  }
}
