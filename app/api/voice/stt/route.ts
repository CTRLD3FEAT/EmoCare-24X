import { NextRequest, NextResponse } from 'next/server'
import { transcribeAudio } from '@/lib/gemini'
import { Language } from '@/types'

const MAX_AUDIO_BYTES = 3 * 1024 * 1024
const AUDIO_TYPES = new Set([
  'audio/aac', 'audio/x-aac', 'audio/flac', 'audio/m4a', 'audio/mp3', 'audio/mpeg',
  'audio/mp4', 'audio/ogg', 'audio/pcm', 'audio/wav', 'audio/x-wav', 'audio/webm',
])

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() || ''
  const legacyJson = contentType === 'application/json'
  const maxBodyBytes = legacyJson ? Math.ceil(MAX_AUDIO_BYTES / 3) * 4 + 1024 : MAX_AUDIO_BYTES
  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    return error('The recording is too large. Try speaking in shorter turns.', 413)
  }

  let audio: string
  let mimeType = contentType
  let rawLang: unknown = request.nextUrl.searchParams.get('lang')
  try {
    if (legacyJson) {
      const body = await request.json()
      audio = typeof body?.audio === 'string' ? body.audio : ''
      mimeType = typeof body?.mimeType === 'string'
        ? body.mimeType.split(';')[0].trim().toLowerCase()
        : 'audio/webm'
      rawLang = body?.lang
      if (audio.length > Math.ceil(MAX_AUDIO_BYTES / 3) * 4) {
        return error('The recording is too large. Try speaking in shorter turns.', 413)
      }
    } else {
      if (!AUDIO_TYPES.has(mimeType)) return error('Unsupported audio format.', 415)
      const bytes = await request.arrayBuffer()
      if (bytes.byteLength > MAX_AUDIO_BYTES) {
        return error('The recording is too large. Try speaking in shorter turns.', 413)
      }
      audio = Buffer.from(bytes).toString('base64')
    }
  } catch {
    return error('Could not read the recording. Try again or type below.', 400)
  }

  if (!audio) return error('Audio is required.', 400)
  if (!AUDIO_TYPES.has(mimeType)) return error('Unsupported audio format.', 415)
  const lang: Language = rawLang === 'ta' || rawLang === 'si' ? rawLang : 'en'
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return error('Speech transcription is unavailable. You can type below instead.', 503)
  }

  const deadline = AbortSignal.timeout(8_000)
  const signal = AbortSignal.any([request.signal, deadline])
  try {
    const text = await transcribeAudio(audio, mimeType, lang, signal)
    return NextResponse.json({ text })
  } catch (cause) {
    if (deadline.aborted) return error('Transcription took too long. Try again or type below.', 504)
    if (!signal.aborted) console.error('STT provider error:', cause instanceof Error ? cause.name : 'UnknownError')
    return error('Could not transcribe the recording. Try again or type below.', 502)
  }
}
