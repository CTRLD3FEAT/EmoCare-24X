import { NextRequest, NextResponse } from 'next/server'
import { lexicalTriage } from '@/lib/nlp/triage'
import { auditAndRefineResponse } from '@/lib/nlp/critic'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { Language } from '@/types'

// Fallback to standard Gemini Flash REST client if live WS is unavailable
const apiKey = process.env.GOOGLE_AI_LIVE_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
const genAI = new GoogleGenerativeAI(apiKey)

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const audioB64 = String(body?.audio || '')
    const mimeType = String(body?.mimeType || 'audio/webm')
    const rawText = String(body?.text || '').trim()
    const lang: Language = ['en', 'si', 'ta'].includes(body?.lang) ? body.lang : 'en'

    let spokenText = rawText

    // If audio blob was sent instead of text, transcribe/analyze it via Gemini Flash
    if (!spokenText && audioB64) {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
      const result = await model.generateContent([
        { text: 'Transcribe this recorded voice message verbatim in its original language. Return ONLY the transcribed text.' },
        { inlineData: { data: audioB64, mimeType } }
      ])
      spokenText = (result.response.text() || '').trim()
    }

    if (!spokenText) {
      return NextResponse.json({ error: 'No speech or text provided' }, { status: 400 })
    }

    // 1. Run deterministic lexical risk triage (Tharun's NLP engine)
    const analysis = lexicalTriage(spokenText, lang)

    // 2. Generate compassionate response via Gemini
    const chatModel = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction: `You are 24X, a compassionate, culturally-attuned mental health crisis companion in Sri Lanka.
Language: ${lang}. Risk Tier: ${analysis.riskTier}.
Provide a warm, grounded response. Never validate suicide. Always offer gentle breathing or Samaritans/Sama Sevana hotlines (1191 / 2477) if distress is high.`
    })

    const chatResult = await chatModel.generateContent(spokenText)
    const draftResponse = chatResult.response.text() || 'I am here with you. You are not alone.'

    // 3. Run post-generation safety critic
    const audit = auditAndRefineResponse({
      userMessage: spokenText,
      draftResponse,
      language: lang,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory,
    })

    return NextResponse.json({
      transcript: spokenText,
      response: audit.refinedResponse,
      riskTier: analysis.riskTier,
      emergencyRequired: analysis.emergencyRequired,
      suggestedActions: analysis.recommendations,
      safetyFlags: audit.flags,
    })
  } catch (error) {
    console.error('Gemini Live proxy error:', error)
    return NextResponse.json(
      { error: 'Could not process live voice request. Please try typing.' },
      { status: 500 }
    )
  }
}