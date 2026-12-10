import { NextRequest, NextResponse } from 'next/server'
import { analyzeCrisisText, generateResponse, getFallbackResponse } from '@/lib/gemini'
import { auditAndRefineResponse } from '@/lib/nlp/critic'
import { formatRAGContextForLLM, retrieveContext } from '@/lib/rag/client'
import { callLanguage, hotlineTwiML, isTwilioForm, readTwilioRequest, twimlResponse } from '@/lib/voice/twilio'

export async function POST(request: NextRequest) {
  if (!isTwilioForm(request)) return new NextResponse(null, { status: 415 })

  const params = await readTwilioRequest(request)
  if (!params) return new NextResponse(null, { status: 403 })

  const lang = callLanguage(request)
  if (lang === 'si') return twimlResponse(lang)
  if (params.Digits === '1') return hotlineTwiML(lang)

  const callerText = params.SpeechResult?.trim()
  if (!callerText) return twimlResponse(lang, getFallbackResponse(lang))

  // Twilio allows at most 15 seconds for call webhooks, including network overhead.
  const signal = AbortSignal.timeout(10_000)
  try {
    const analysis = await analyzeCrisisText({ message: callerText, language: lang }, signal)
    signal.throwIfAborted()
    const ragContext = await retrieveContext(callerText, lang, analysis.riskTier)
    const context = [
      'Voice webhook turn: Keep the reply brief, warm, and natural to hear aloud.',
      formatRAGContextForLLM(ragContext, analysis),
    ].join('\n\n')

    const draftResponse = await generateResponse(callerText, lang, context, [], signal)
    signal.throwIfAborted()
    const reply = auditAndRefineResponse({
      userMessage: callerText,
      draftResponse,
      language: lang,
      riskTier: analysis.riskTier,
      trajectory: analysis.trajectory,
    }).refinedResponse

    return twimlResponse(lang, reply)
  } catch {
    return hotlineTwiML(lang)
  }
}

export { incomingTwilioCall as GET } from '@/lib/voice/twilio'
