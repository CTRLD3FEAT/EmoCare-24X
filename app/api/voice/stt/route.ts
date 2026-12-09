import { NextRequest, NextResponse } from 'next/server'
import { transcribeAudio } from '@/lib/gemini'
import { transcribeWithAzure } from '@/lib/azure/stt'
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

    // Preferred: Microsoft Azure STT when AZURE_SPEECH_KEY + AZURE_SPEECH_REGION
    // are set and the format is one of wav/mp3/m4a/ogg (the voice page now posts
    // 16 kHz mono WAV). Returns null otherwise → Gemini fallback below.
    const azureText = await transcribeWithAzure(audio, mimeType, lang)
    if (azureText) {
      return NextResponse.json({ text: azureText, sttUsed: 'azure' })
    }

    const text = await transcribeAudio(audio, mimeType, lang)
    return NextResponse.json({ text, sttUsed: 'gemini' })
  } catch (error) {
    console.error('STT API error:', error)
    return NextResponse.json(
      { error: 'Could not transcribe audio. Please try again.' },
      { status: 500 }
    )
  }
}