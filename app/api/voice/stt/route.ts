import { NextRequest, NextResponse } from 'next/server'
import { transcribeAudio } from '@/lib/gemini'
import { Language } from '@/types'

// Cross-platform speech-to-text fallback.
// The voice page records audio with MediaRecorder (works in Firefox/Safari) and
// posts the clip here; Gemini transcribes it. Chrome uses realtime SpeechRecognition
// instead, so this route is the non-Chrome path.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const audio = String(body?.audio || '') // base64 (no data: prefix)
    const mimeType: string = body?.mimeType || 'audio/webm'
    const lang: Language = ['en', 'si', 'ta'].includes(body?.lang) ? body.lang : 'en'

    if (!audio) {
      return NextResponse.json({ error: 'audio is required' }, { status: 400 })
    }

    const text = await transcribeAudio(audio, mimeType, lang)
    return NextResponse.json({ text })
  } catch (error) {
    console.error('STT API error:', error)
    return NextResponse.json(
      { error: 'Could not transcribe audio. Please try again.' },
      { status: 500 }
    )
  }
}
