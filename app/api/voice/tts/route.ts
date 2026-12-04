import { NextRequest, NextResponse } from 'next/server'
import { TextToSpeechClient } from '@google-cloud/text-to-speech'

// Premium neural voices per language — all SSML-capable GCP TTS voices
const VOICE_CONFIG: Record<string, { name: string; lang: string }> = {
  en: { name: 'en-US-Journey-D', lang: 'en-US' },    // warm, empathetic narrative voice
  si: { name: 'si-LK-PassilaNeural', lang: 'si-LK' }, // native Sinhala neural
  ta: { name: 'ta-IN-PallaviNeural', lang: 'ta-IN' }, // native Tamil neural
}

export async function POST(request: NextRequest) {
  const key = process.env.GOOGLE_CLOUD_TTS_API_KEY
  if (!key) {
    return NextResponse.json({ error: 'TTS_KEY missing — set GOOGLE_CLOUD_TTS_API_KEY in .env.local' }, { status: 500 })
  }

  try {
    const body = await request.json()
    const text = String(body?.text || '').trim()
    const lang = ['en', 'si', 'ta'].includes(body?.lang) ? body.lang : 'en'
    const cfg = VOICE_CONFIG[lang]

    if (!text) {
      return NextResponse.json({ error: 'text is required' }, { status: 400 })
    }

    // Wrap in SSML for natural pacing and empathy-appropriate pauses
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean)
    const ssmlText = `<speak>${sentences.map(s => `${s.trim()}<break time="350ms"/>`).join('')}</speak>`

    const client = new TextToSpeechClient({ apiKey: key })
    const [response] = await client.synthesizeSpeech({
      input: { ssml: ssmlText },
      voice: { languageCode: cfg.lang, name: cfg.name },
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.90, pitch: -2.0, volumeGainDb: 0.5 },
    })

    const audioContent = response.audioContent as string
    return NextResponse.json({
      audio: `data:audio/mp3;base64,${audioContent}`,
      durationMs: estimateDuration(text),
    })
  } catch (e: any) {
    console.error('GCP TTS error:', e.message?.slice(0, 300))
    return NextResponse.json({ error: e.message || 'TTS synthesis failed' }, { status: 500 })
  }
}

function estimateDuration(text: string): number {
  const words = text.split(/\s+/).length
  const wpm = 140 // empathetic, slightly slower pace
  return Math.ceil((words / wpm) * 60 * 1000)
}
