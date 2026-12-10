import { NextRequest, NextResponse } from 'next/server'
import { TextToSpeechClient } from '@google-cloud/text-to-speech'

const VOICE_CANDIDATES: Record<'en' | 'ta', Array<{ name: string; lang: string }>> = {
  en: [
    { name: 'en-US-Chirp3-HD-Aoede', lang: 'en-US' },
    { name: 'en-US-Neural2-F', lang: 'en-US' },
  ],
  ta: [
    { name: 'ta-IN-Wavenet-A', lang: 'ta-IN' },
    { name: 'ta-IN-Standard-A', lang: 'ta-IN' },
  ],
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const text = String(body?.text || '').trim()
    const rawLang = body?.lang
    const lang: 'en' | 'si' | 'ta' =
      rawLang === 'si' || rawLang === 'ta' || rawLang === 'en' ? rawLang : 'en'

    if (!text) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 })
    }

    const key = process.env.GOOGLE_CLOUD_TTS_API_KEY
    if (!key) {
      return NextResponse.json({
        fallback: 'browser',
        code: 'TTS_KEY_MISSING',
      })
    }

    // Standard GCP TTS endpoints generally lack native si-LK voices; fall back cleanly to browser TTS
    if (lang === 'si') {
      return NextResponse.json({
        fallback: 'browser',
        code: 'SI_BROWSER_FALLBACK',
      })
    }

    const client = new TextToSpeechClient({ apiKey: key })
    const candidates = VOICE_CANDIDATES[lang]

    for (const cfg of candidates) {
      try {
        const [response] = await client.synthesizeSpeech({
          input: { text },
          voice: { languageCode: cfg.lang, name: cfg.name },
          audioConfig: {
            audioEncoding: 'MP3',
            speakingRate: 0.94,
          },
        })

        const rawContent = response.audioContent
        const audioBase64 =
          typeof rawContent === 'string'
            ? rawContent
            : Buffer.from(rawContent || []).toString('base64')

        if (audioBase64) {
          return NextResponse.json({
            audio: `data:audio/mpeg;base64,${audioBase64}`,
            durationMs: estimateDuration(text),
            voice: cfg.name,
          })
        }
      } catch (voiceErr: unknown) {
        const msg = voiceErr instanceof Error ? voiceErr.message : String(voiceErr)
        console.warn(`GCP TTS voice "${cfg.name}" failed:`, msg.slice(0, 200))
      }
    }

    return NextResponse.json({
      fallback: 'browser',
      code: 'TTS_FALLBACK',
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'TTS synthesis failed'
    console.error('GCP TTS route error:', message.slice(0, 300))
    return NextResponse.json({
      fallback: 'browser',
      code: 'TTS_ERROR_FALLBACK',
    })
  }
}

function estimateDuration(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length
  const wpm = 145
  return Math.ceil((words / wpm) * 60 * 1000)
}
