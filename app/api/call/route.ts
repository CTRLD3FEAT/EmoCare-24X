import { NextRequest, NextResponse } from 'next/server'
import { generateResponse } from '@/lib/gemini'
import { Language } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { message, lang = 'en', sessionId } = body

    const language: Language = ['en', 'si', 'ta'].includes(lang) ? lang : 'en'

    // Generate voice response using Gemini
    const responseText = await generateResponse(
      message || 'Hello, I am calling for support.', 
      language,
      'Voice call context: User is speaking on phone in Sri Lanka.'
    )

    return NextResponse.json({
      sessionId: sessionId || `call-${Date.now()}`,
      language,
      response: responseText,
      twiml: generateTwiML(responseText, language),
    })
  } catch (error) {
    console.error('Call API error:', error)
    return NextResponse.json(
      { error: 'Failed to process voice request' },
      { status: 500 }
    )
  }
}

function generateTwiML(text: string, lang: Language): string {
  const safeText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  
  const langCode = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-IN' : 'en-US'
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say language="${langCode}">${safeText}</Say>
  <Pause length="1"/>
  <Say>Press 1 to speak again, or hang up.</Say>
  <Gather numDigits="1" action="/api/call/input" method="POST">
    <Say language="${langCode}">Please press any key to continue.</Say>
  </Gather>
</Response>`
}
