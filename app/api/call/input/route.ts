import { NextRequest, NextResponse } from 'next/server'
import { analyzeCrisisText, generateResponse, getFallbackResponse } from '@/lib/gemini'
import { auditAndRefineResponse } from '@/lib/nlp/critic'
import { formatRAGContextForLLM, retrieveContext } from '@/lib/rag/client'
import { escapeHtml } from '@/lib/utils'
import { Language } from '@/types'

function resolveLanguage(rawLang: string | null | undefined): Language {
  return rawLang === 'si' || rawLang === 'ta' || rawLang === 'en' ? rawLang : 'en'
}

function twimlResponse(xml: string, status = 200): NextResponse {
  return new NextResponse(xml, {
    status,
    headers: { 'Content-Type': 'text/xml; charset=utf-8' },
  })
}

function buildGatherTwiML(message: string, lang: Language): string {
  const safeText = escapeHtml(message)
  const langCode = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-IN' : 'en-US'

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="${langCode}">${safeText}</Say>
  <Pause length="1"/>
  <Gather input="speech dtmf" numDigits="1" timeout="6" action="/api/call/input?lang=${lang}" method="POST">
    <Say language="${langCode}">Please continue speaking whenever you are ready, or press 1 for crisis hotlines.</Say>
  </Gather>
</Response>`
}

export async function POST(request: NextRequest) {
  const url = new URL(request.url)
  let lang: Language = resolveLanguage(url.searchParams.get('lang'))

  try {
    const contentType = request.headers.get('content-type') || ''
    let speechResult = ''
    let digits = ''

    if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await request.formData()
      speechResult = String(form.get('SpeechResult') || '').trim()
      digits = String(form.get('Digits') || '').trim()
      lang = resolveLanguage(String(form.get('lang') || lang))
    } else {
      const body = await request.json().catch(() => ({}))
      speechResult = String(body?.SpeechResult || body?.message || '').trim()
      digits = String(body?.Digits || '').trim()
      lang = resolveLanguage(body?.lang || lang)
    }

    if (digits === '1') {
      return twimlResponse(buildGatherTwiML(getFallbackResponse(lang, true), lang))
    }

    const callerText = speechResult || 'I am still here and need someone to listen.'
    const analysis = await analyzeCrisisText({
      message: callerText,
      language: lang,
    })

    const ragContext = await retrieveContext(callerText, lang, analysis.riskTier)
    const contextString = [
      'Voice webhook turn: Keep the reply brief, warm, and natural to hear aloud.',
      formatRAGContextForLLM(ragContext, analysis),
    ].join('\n\n')

    const draftResponse = await generateResponse(callerText, lang, contextString)
    const criticResult = auditAndRefineResponse({
      userMessage: callerText,
      draftResponse,
      language: lang,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory,
    })

    return twimlResponse(buildGatherTwiML(criticResult.refinedResponse, lang))
  } catch (error) {
    console.error('Call input webhook error:', error)
    return twimlResponse(buildGatherTwiML(getFallbackResponse(lang, true), lang))
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const lang = resolveLanguage(url.searchParams.get('lang'))
  return twimlResponse(buildGatherTwiML(getFallbackResponse(lang), lang))
}
